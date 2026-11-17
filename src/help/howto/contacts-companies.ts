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
    "how do I make a list of contacts",
    "how do I create a segment",
    "how do I delete a segment",
    "how do I delete a list",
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
      asks: ["how do I add a contact", "add a contact to my crm", "new contact"],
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
      asks: ["upload my customer list", "import contacts from a spreadsheet"],
      steps: [
        "On CRM & Marketing → CRM → Contacts, click Import.",
        "Under Upload a file, choose an Excel (.xlsx) or .csv file. Your column names are matched for you; First Name, Given Name and E-mail all work.",
        "Check the green line: how many contacts are ready, and the first row it read.",
        "Click Import (it shows the number, for example Import 120). People already in your contacts are merged, not doubled.",
        "Click Pick a CSV file. The first row must be the header, and one upload holds up to 10,000 contacts.",
        "Under CSV column, Sample value and Map to field, check that each of your columns points at the right contact field.",
        "Optional: under Add to list pick a list, and under Tags type tags separated by commas (for example imported, q4-event), so everyone from this file is grouped.",
        "Click Import contacts. The result shows Total rows, Imported, Merged (already in your contacts by email) and Skipped/Errored, with the first rows that failed and why.",
        "To bring in another file, click Import another file. Click View contacts to see the people you added.",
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
      asks: ["remove a customer from my crm", "delete a person from my contacts"],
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
    {
      heading: "Steps: add your first contacts when the list is empty",
      asks: ["my contacts page says no contacts yet", "where do I start with my contacts", "how do I put my first customers in"],
      steps: [
        "Open CRM & Marketing → CRM → Contacts. A new business sees No contacts yet with two buttons.",
        "Click Add contact to type one person in, or click Import CSV to bring in a spreadsheet.",
        "A form on your website or a SPARK form also fills this list on its own: filled-in forms land here without any typing.",
        "Importing the same file twice never doubles anyone, because people are matched by their email.",
      ],
    },
    {
      heading: "Steps: add many contacts at once (Bulk add)",
      asks: ["how do I enter lots of people quickly", "I have twenty business cards to type in", "how do I add several contacts in one go"],
      steps: [
        "Open CRM & Marketing → CRM → Contacts and click Bulk add above the list.",
        "A grid opens called Bulk add contacts. Type First name, Last name, Email and Phone across each row, like a spreadsheet. Press Tab off the last box and a new row appears.",
        "Use Remove this row to drop a row you do not want, then click Save all.",
        "Good for twenty people from an event. For hundreds, import a file instead.",
      ],
    },
    {
      heading: "Steps: make a list of contacts, or delete one",
      asks: ["how do I group people for one campaign", "how do I remove a list I don't need", "how do I add people to a list"],
      steps: [
        "Open CRM & Marketing → CRM → Lists and click New list.",
        "Type the List name (for example Holiday VIPs) and, if you like, a Description. Click Create.",
        "Click the list to open it, then use Add contacts: search by name, email, phone or company and add the people you want.",
        "A list holds exactly the people you put in. Pick it when you send a campaign to a specific group.",
        "To rename it, click Edit inside the list and save. To remove it, open the list and click Delete list. The people stay in your contacts; only the list goes.",
        "If you run more than one business, the Lists page also has New list from the other business: it copies a tagged group of people between your businesses, and says how many before it copies.",
      ],
    },
    {
      heading: "Steps: make a segment that fills itself, or delete one",
      asks: ["how do I make a group that updates itself", "how do I build a smart list from a rule", "how do I get rid of a segment"],
      steps: [
        "Open CRM & Marketing → CRM → Segments and click New segment. With no segments yet, Start with a template offers ready-made ones: Hot leads, Engaged in the last 30 days, Gone quiet (60+ days), Has a phone, no email, and Customers.",
        "Type a name. Under the rule, pick a field and what it should match, then click Add rule for each extra rule.",
        "Watch the count of who matches as you build it. A segment that matches everyone cannot be saved, so add at least one narrowing rule.",
        "Click Create segment. People join and leave the segment on their own as their details change, unlike a list that you fill by hand.",
        "To change it, click the segment, edit the rules and click Save changes. To remove it, open it and click Delete segment. The people stay in your contacts.",
      ],
    },
    {
      heading: "Steps: add a custom field to contacts, jobs or deals",
      asks: ["how do I add my own box to a contact", "how do I store an extra detail about a customer", "what does ticking merge field do"],
      steps: [
        "Open Settings (the gear) → SPARK → Custom Fields. Pick the kind of record at the top (a customer, a property, a job or a deal).",
        "Click to add a field. Type its Label (for example Trigger depth), pick the Type, add Help text and, for a pick-list, the Options one per line or separated by commas.",
        "Under Show on, tick every place the field should appear. A field with nothing ticked is stored and shown nowhere, which keeps an internal field internal.",
        "Merge field is the one that reaches customers: ticking it puts the field in the merge-tag picker and in what is actually sent, so tick it only for something you are happy for a customer to read.",
        "The Key (how it is stored, and what a merge tag is built from) cannot change later, so choose it with care.",
      ],
    },
    {
      heading: "Steps: take a role away from a person, or delete a contact from their window",
      asks: ["how do I take a role off a person", "how do I remove someone's role at a company", "where is the delete button on a contact"],
      steps: [
        "Open CRM & Marketing → CRM → Contacts, click a person and look at the card that shows their role at each company.",
        "Each role is a small tag. Click the X on it (hover text: Remove this role) to take that role away. The person stays in your contacts.",
        "To delete the person completely, open their window and click Delete contact. It asks you to confirm first.",
      ],
    },
    // 17 Nov 2026 (question bank from the screens): SparkContactsPage.tsx, SparkContactModal.tsx, SparkTagsModal.tsx,
    // SparkListsPage.tsx, SparkListDetailModal.tsx, SparkAccountsPage.tsx, SparkContact360Page.tsx, SparkHealthScorePage.tsx.
    {
      heading: "Steps: change a person's details, company, list or tags",
      asks: ["how do I edit a contact", "how do I change someone's email or phone", "how do I add a tag to one person"],
      steps: [
        "Open CRM & Marketing → CRM → Contacts and click the person (someone at a company is inside that company's row). Their window opens on Overview.",
        "Click Edit under Profile to change the First name, Last name, Title, Email, Phone, Mobile (can receive texts), address, Company and Role at the company, then save. Company details are edited on the company: click its name to open it.",
        "Lifecycle shows their lifecycle status and lets you change it.",
        "On Lists, pick a list under Add to a list and click Add; Remove takes them off one. On Tags, pick a tag and click Add tag, or type a new one under Create new tag; the X on a tag removes it.",
        "On Notes, type under Add an internal note and click Add note. Activity shows their Email history and SMS history.",
        "Mark inactive adds the inactive tag and keeps their history.",
      ],
    },
    {
      heading: "Steps: stop marketing email to one person (unsubscribe), or let them get it again",
      asks: ["how do I unsubscribe someone", "how do I take someone off my mailing list", "a customer asked me to stop emailing them"],
      steps: [
        "Open CRM & Marketing → CRM → Contacts and click the person.",
        "Click Edit and switch Marketing emails off. Off: no campaigns or newsletters go to this person; invoices and receipts still go. On puts them back.",
        "A person who clicked unsubscribe in one of your emails shows Unsubscribed on their row and Email unsubscribed: campaigns will be suppressed in their window. They are never sent to again, and that cannot be switched off for them.",
        "Bounced: needs a new address on a row means mail to that address failed. Get a current address and edit it in.",
        "Do not delete someone just to stop emailing them: an unsubscribed contact stays blocked, but a deleted one can be added again by a later import.",
        "Texts are separate: a person who replied STOP is listed under People who asked you to stop texting on Account menu (top right) → All settings → Phone & texting.",
      ],
    },
    {
      heading: "Steps: make, rename, merge or delete a tag",
      asks: ["how do I delete a tag", "how do I rename a tag", "I have two tags that mean the same thing"],
      steps: [
        "Open CRM & Marketing → CRM → Contacts and click Tags above the list. The Tags window lists every tag; Find a tag searches them.",
        "To make one, type its name under New tag, pick a color and click Create. A tag is a fact about a person, like Newsletter subscriber or VIP, that only some contacts have. If every contact would need a value, use a custom field instead.",
        "Rename changes a tag's name everywhere it is used.",
        "Two tags with almost the same name are marked possible duplicate. Click Merge (Fold this tag into another), choose the tag to keep, and everyone tagged keeps that one; the other tag is then deleted.",
        "Delete asks first and says how many contacts the tag will be removed from. The contacts themselves are not affected. A tag marked managed is applied automatically by the platform.",
        "To tag several people at once, tick them on Contacts, click Tag, pick the tag and click Apply tag.",
        "These are contact tags. A website post's tags are set on the post in Digital Presence → Website → Posts, and a bank line's tags are in Ledger & Reporting.",
      ],
    },
    {
      heading: "Steps: download your contacts as a spreadsheet (Export)",
      asks: ["how do I export my contacts", "can I get my customer list out as a csv", "how do I back up my contact list"],
      steps: [
        "Open CRM & Marketing → CRM → Contacts.",
        "Narrow the list first if you want only some: type in the search box, or click All, People only, Active, Bounced, Unsubscribed or No email.",
        "Click Export above the list. A CSV file downloads with the rows on screen: kind, name, email, phone, domain, people, locations, tier and score. A company row is exported as a company row.",
        "For a copy of everything in your account, not only contacts, see Get a copy of all your data under Plan & Pricing.",
      ],
    },
    {
      heading: "Steps: send a campaign to a list or to the people you ticked",
      asks: ["how do I email one list", "how do I email just a few contacts", "how do I send to a segment"],
      steps: [
        "To a list: open CRM & Marketing → CRM → Lists and click Send on the list's row (Send a campaign to this list). An empty list says Add contacts first.",
        "The campaign composer opens with that list as the recipients: write it, then Save draft, Schedule or Send now.",
        "To a few people you pick: a campaign always goes to a list, so put them on one first. Click New list on the Lists page, open the list and use Add contacts, then click Send on its row.",
        "On CRM & Marketing → CRM → Contacts, ticking people and clicking Send campaign opens the Campaigns page. It does not carry the ticked people into a campaign.",
        "In the composer, Recipients (list) shows your lists only. A segment is not offered in that box today. Segments are picked as the audience of an NPS schedule and as the source in Audience Sync.",
      ],
    },
    {
      heading: "Steps: add people to a list or take them off",
      asks: ["how do I remove someone from a list", "how do I put a contact on a list", "how do I see who is on a list"],
      steps: [
        "Open CRM & Marketing → CRM → Lists and click the list. Its window shows Details and Members.",
        "Click Add contacts, type in Search contacts by name, email, phone or company, and add the people you want; click Done adding when you finish.",
        "To take someone off, click Remove on their row and confirm. They stay in your contacts; only their place on this list goes.",
        "From a person instead: open them on Contacts, and on Lists pick a list under Add to a list, or click Remove beside one.",
        "The Lists page counts Total lists, Populated and Total members, and Search lists finds one by name.",
      ],
    },
    {
      heading: "Steps: edit or delete a company",
      asks: ["how do I change a company's name or website", "how do I delete a company", "how do I see everyone at a company"],
      steps: [
        "Open CRM & Marketing → CRM → Companies. The cards at the top count Total, At-risk and Tracked revenue; All, With contacts, Empty and At risk filter the list, and Search companies finds one.",
        "Click a company to open its page. Everyone at this company lists its people with their roles.",
        "Click Edit to open Edit company: Name, Domain, Industry, Website, Phone, Employee count and Annual revenue. Contacts with an email at that domain link to the company by themselves.",
        "Click Delete to remove the company. From the Contacts list, the company's menu offers Delete company and its people, where you choose Delete the company and its people or Company only. Everything comes back from the trash for 30 days.",
      ],
    },
    {
      heading: "Steps: see everything about one person (Contact 360°)",
      asks: ["where is contact 360", "how do I see a customer's whole history", "what has this person bought and opened"],
      steps: [
        "Contact 360° opens from a person, not from the menu. Open CRM & Marketing → CRM → Contacts, click the dots at the right end of the person's row and click See everything about this person. A lead's window has the same link.",
        "The page gathers what the platform knows about that one person across CRM & Marketing, Invoicing & Administration and Digital Presence: Profile (Email, Phone, Lead score, Location), Tags, Lists, Recent Activity, Email Events, SMS Sends, SPARK Deals, OLIVER Jobs and Notes.",
        "It is read-only. To change something, go to the page it came from: the person's own window for their details, the deal for a deal, the job for a job.",
        "Opened on its own with no person, it says Open this from a person.",
      ],
    },
    {
      heading: "Steps: read the Customer Health Score",
      asks: ["where is the health score", "which customers are at risk", "what does champion mean on a contact"],
      steps: [
        "The Customer Health Score has no row of its own in the menu. Open CRM & Marketing → Insights → Overview, click an area and then one of its reports to open the full table. In the list of reports on the left, under More reports, click Contact scoring: tiers and a contact lookup.",
        "Each person gets a score from 0 to 100 that adds up Engagement (up to 40), Recency (up to 20), Tenure (up to 15) and Behavioral score (up to 15), less any Negative signals.",
        "Tier distribution shows how many people are Champion, Engaged, Warm, Cold or At Risk. Champions are your best customers; At Risk need attention. Click a tier to see sample people in it.",
        "To see one person's breakdown, type their Contact ID and click Look up.",
        "A company's own health shows on CRM & Marketing → CRM → Companies, in the Health column and the At risk filter.",
      ],
    },
  ],
};
