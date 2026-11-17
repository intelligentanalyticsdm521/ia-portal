import type { HelpTopic } from "./types";

// Words checked against src/pages/spark/SparkContactsPage.tsx (the header
// buttons, the New contact and Import contacts drawers, the row ... menus),
// src/pages/spark/SparkAccountsPage.tsx, src/components/customers/CompanyDeleteDialog.tsx,
// src/components/customers/RolesCard.tsx and src/components/spark/SparkContactModal.tsx, 31 Oct 2026.
export const TOPIC: HelpTopic = {
  id: "contacts-companies",
  group: "spark",
  title: "Add and manage contacts and companies",
  short: "Contacts and companies",
  answer:
    "Contacts are everyone you know, one row per person, and companies are the businesses they work for. They live in {path}. That page lists your companies first, then the people who are not at a company, and is where you add, import, open and delete them.",
  learn: "To learn how to add and manage them:",
  path: ["CRM & Marketing", "CRM", "Contacts"],
  open: { label: "Open Contacts", route: "/app/services/spark_contacts" },
  tour: ["spark.spark_contacts", "spark.spark_accounts"],
  selfGuided: ["spark.spark_contacts"],
  asks: [
    "how do I add a contact",
    "how do I add a customer",
    "how do I import contacts",
    "how do I add a company",
    "how do I delete a contact",
    "how do I delete a company and its people",
    "where is the row menu on contacts",
    "where are my contacts",
    "how do I upload a spreadsheet of customers",
    "how do I see the people at a company",
  ],
  minutes: 6,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What they are",
      text: [
        "A contact is one person you can email, text or call. A company is the business they work for, so four people at one firm sit together under one company. If you sell to households, you can mostly ignore companies.",
        "The Contacts list shows companies first, then a line that reads People not at a company, then those people (form fills, bookings, personal addresses). Someone who works at a company is reached through that company's row.",
      ],
    },
    {
      heading: "Add one person",
      steps: [
        "Open CRM & Marketing → CRM → Contacts.",
        "Click New contact (top right).",
        "Type the First name and Last name.",
        "Type their Email and Phone.",
        "Under Company, search your companies or type a new one, and pick their Role at this company.",
        "Click Save contact. They show in the list straight away. Saving a contact never emails them.",
      ],
    },
    {
      heading: "Import a spreadsheet",
      steps: [
        "On CRM & Marketing → CRM → Contacts, click Import.",
        "Under Upload a file, choose an Excel (.xlsx) or .csv file. Your column names are matched for you; First Name, Given Name and E-mail all work.",
        "Check the green line: how many contacts are ready, and the first row it read.",
        "Click Import (it shows the number, for example Import 120). People already in your contacts are merged, not doubled.",
      ],
    },
    {
      heading: "A person's ... menu",
      steps: [
        "On the person's row, click ... at the right end.",
        "Open shows their window: Overview, Activity, Notes, Lists, Tags and Delete.",
        "See everything about this person opens their whole history on one page.",
        "Delete asks first: it checks what is linked to them (invoices, subscriptions, proposals) and shows it. Click Confirm delete to go ahead. It comes back from the trash for 30 days.",
      ],
    },
    {
      heading: "Add a company",
      steps: [
        "Click Companies at the top of the Contacts page, or open CRM & Marketing → CRM → Companies.",
        "Click New company.",
        "Type the Name, the Domain (the part of their email after the @), the Industry and the Website.",
        "Click Create company. Contacts with an email at that domain link to it by themselves.",
        "Click the company to open its page. Add person under its roles makes a new contact at the company on the spot.",
      ],
    },
    {
      heading: "A company's ... menu",
      steps: [
        "On CRM & Marketing → CRM → Contacts, find the company's row (companies are at the top) and click ... at the right end.",
        "Open company goes to the company's page.",
        "People here lists everyone at the company. Click a name to open that person's window.",
        "Delete company and its people sits last, in red. It lists who is at the company first.",
        "Click Delete the company and its people to remove all of them, or Company only to keep the people. Cancel changes nothing. Everything comes back from the trash for 30 days.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "List, Kanban and Companies sit together at the top of the Contacts page. Kanban shows your people by lifecycle status; drag a card to move someone.",
        "Tick several people to Tag, Mark inactive or Delete them all at once.",
        "The All count above the list is every contact you have, people at a company included, the same number as CONTACTS in the strip at the top of the page and the number your SPARK plan counts. People only counts the people who are not at a company. Both update as soon as you save, import or delete.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: delete a contact",
      steps: [
        "Open CRM & Marketing → CRM → Contacts.",
        "Tick the person (or several people), then press Delete. To keep their history but stop them showing as active, press Mark inactive instead.",
        "Someone who asked to stop hearing from you: unsubscribe them rather than delete them, so a later import never adds them back.",
      ],
    },
    {
      heading: "Troubleshooting: contacts and imports",
      steps: [
        "An import brought in fewer people than the file has: people already in your contacts are merged, not doubled, and rows with no name, email or phone are left out.",
        "Columns came in wrong: check the first row the green line read before pressing Import. Name your columns plainly (First Name, Last Name, Email, Phone) and import again; people already in are merged.",
        "The All count or CONTACTS at the top looks wrong: someone added at a company shows inside that company's row (open the company to see them), not as a row of their own, but they are counted in All and in CONTACTS. Both numbers update right after Save contact; if they still look old, reload the page.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
