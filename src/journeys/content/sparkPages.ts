// sparkPages.ts — teaching copy for every page in the SPARK nav, in order.
//
// SPARK is safe to practice in (a contact is not a payment), so the hands-on
// exercises live here: create a contact, then delete it. Nothing in this
// walkthrough ever sends an email to a real person — the campaign exercise
// stops at "save as draft".
import type { PageContentMap } from "../pageGuide";
import { BRAND } from "../../config/brand";
import { MANAGER_NAMES } from "../../lib/managerNames";
// 26 Nov 2026 (Gate B): the new widgets are taught only where the build offers them.
import { STUDIO_OFFERED_WIDGETS } from "../../design/offeredSwitch";

/** Said by the new Referrals page's stops while its switch is off (16 Nov 2026, PLAN_IDA_WORK 6.4). */
const REFERRALS_NOT_ON = "This part of Referrals shows once the new Referrals page is turned on for your business.";


/** A workflow row on Journeys, the Lead Journey first (D-TOUR768-CRM-STOP49/51..55, 29 Nov 2026). */
const FLOW_ROW = "[data-flow-lead], [data-flow-row], [data-flows-new]";
/** Said by a stop about a card inside the workflow builder while the builder is not open. */
const IN_BUILDER = "This card is in the workflow builder, which is not open now. After the Tour, click a workflow's row to open it in the builder.";

export const SPARK_PAGES: PageContentMap = {
  // ── Dashboard ───────────────────────────────────────────────────────────
  spark_overview: {
    title: "Two tools wearing one coat",
    body:
      "SPARK is a CRM (who you know) and marketing (what you send them). Nearly everyone starts with the sending, and that's exactly why most CRMs get abandoned within a year. We'll walk it in the order that sticks: people in, organized, then sending.",
  },

  // ── CRM ─────────────────────────────────────────────────────────────────
  spark_contacts: {
    title: "Contacts: the foundation everything keys off",
    body:
      "One row per human. Every campaign, automation, deal and score points back to a contact. CRMs don't die from missing features: they die when people stop trusting the data. Fifty contacts you trust beat five thousand you don't. From 80% of your plan's contacts an orange note here says how many you have and how many are left, with the next plan or volume and its price, and an x to close it. All counts every contact, people at a company included; when they are all in use, Save contact shows a red box in the New contact drawer and the list stays.",
    onPage: [
      {
        // D4 (Brandon 2026-07-30): "Make sure the tours walk through the
        // company tab and explains the difference there." Companies stopped
        // being its own nav page and became a view here, so the tour has to
        // teach the distinction rather than assume it's obvious.
        title: "List, Kanban and Companies",
        body:
          "List is the page you are on: companies first, then the people who are not at a company (form fills, bookings, personal addresses). Someone who works at a company is reached through that company's row. Kanban shows your people by lifecycle status; drag a card to move them. Companies opens the Companies page, where each business has its people, roles, billing and notes. A contact is a person you can email; a company is who pays the bill. If you sell to households, you can ignore Companies entirely.",
        targetSelector: 'button[data-tour="contacts-companies-tab"]',
        placement: "bottom",
      },
      {
        title: "A person's ... menu",
        body:
          "Every person's row ends in ... (Options). Open shows their window. See everything about this person opens their whole history on one page. Delete asks first and shows anything linked to them, like invoices; it can be undone from the trash for 30 days.",
        targetSelector: '[data-tour="contact-row-menu"]',
        placement: "left",
      },
      {
        title: "A company's ... menu",
        body:
          "A company's row has its own ... menu. Open company goes to the company's page. People here lists everyone at that company; click a name to open their window. Delete company and its people sits last, in red: it lists the people first, then lets you delete the company and its people, or the company only. Everything comes back from the trash for 30 days.",
        targetSelector: '[data-tour="contact-company-menu"]',
        placement: "left",
      },
      {
        title: "Import brings your list in",
        body:
          "A spreadsheet, your phone, an old system: Import takes .csv or Excel .xlsx, matches your column names automatically (\"First Name\", \"Given Name\" and \"E-mail\" all work) and shows you what it found before anything is saved. Duplicates merge into the existing contact instead of creating twins. This one button is usually the difference between a CRM that gets used and one that doesn't.",
        targetSelector: 'button[data-tour="contact-import"]',
        placement: "bottom",
      },
      // D-PBP-S4-CONTACTS-DOC (29 Nov 2026): the three header buttons the tour never named.
      {
        title: "Export, Tags and Bulk add",
        body:
          "Export downloads the rows on screen as a spreadsheet; search or pick a pill first to get only those. Tags opens every tag: make, rename, merge or delete one. Bulk add opens a grid to type many people at once, then Save all; for hundreds, use Import.",
        targetSelector: 'button[data-tour="contact-export"], button[data-tour="contact-tags"], button[data-tour="contact-bulk-add"]',
        placement: "bottom",
      },
      // The shared Add drawer (approved 17 Nov 2026): the same form OLIVER > Customers opens.
      {
        title: "New contact: a person or a business",
        body:
          "New contact opens one drawer, the same one OLIVER uses. Who is this?: Individual (a person, one address) or Business (a company with its main contact, office phone, Billing email and one or several locations, each with its own contact when someone else runs it). Several emails and phones, each labeled; the first is Main. The For SPARK box sets the Lifecycle status, Tags, lists and Marketing emails. Before saving it checks your records and asks; it never joins two people because they share a phone.",
        targetSelector: 'button[data-tour="new-contact"]',
        placement: "bottom",
      },
      {
        title: "A person's window: calls and lifecycle status",
        body:
          "Click a person to open their window. Under Call list, Add to call list puts them on your calls for today; if they are already on it you see the call and the five outcome buttons. Their lifecycle status, tags and notes are there too, so the whole picture is one click away.",
        // D-TOUR768-CRM-STOP8 (29 Nov 2026): lights a PERSON's name (the list shows companies first), the thing the words say
        // to click; the name itself, so a table scrolled sideways comes back to it.
        targetSelector: '[data-contact-name="person"], [data-contact-name], [data-card-row]',
        placement: "bottom",
        whenMissing: "No people here yet. Once you add one, click their row to open their window.",
      },
      // 16 Nov 2026 (PLAN_IDA_WORK 6.4, MOCKUP_SPARK_REFERRALS section 2): a customer's referral link, behind the switch.
      {
        title: "A customer's referral link",
        body:
          "A customer's window shows their own referral link: your referral program's form with their code. Copy it, or Text it and Email it open your own texting or email app with a short message and the link. Friends who fill in your form from it show on Referrals as referred by this customer.",
        targetSelector: '[data-tour="contact-referral-link"]',
        placement: "top",
        whenMissing: "Open a customer's window: the link shows for customers once the new Referrals page is on for your business and a program has its form.",
      },
    ],
    doIt: [
      {
        targetSelector: 'button[data-tour="new-contact"]',
        advance: "click",
        title: "Let's create a record together",
        body: "We'll make a throwaway contact called Test, then delete it, so you've done the whole cycle once and nothing is left behind.",
        placement: "bottom",
      },
      {
        targetSelector: 'input[data-tour="contact-first-name"]',
        advance: "input",
        waitForMs: 1500,
        title: "First name, type: Test",
        body: "Type Test. Press Enter when you're done, or click Next: it waits for you to finish, it won't jump ahead mid-word.",
        placement: "right",
      },
      {
        targetSelector: 'input[data-tour="contact-email"]',
        advance: "input",
        title: "Email, type: test@email.com",
        body: "Type test@email.com. This is the field SPARK matches on for campaigns and opens. Creating a contact never emails them.",
        placement: "right",
      },
      {
        targetSelector: 'button[data-tour="save-contact"]',
        advance: "click",
        title: "Save the record",
        body: "Click Save contact. Your contact is stored immediately; the drawer says Saved. and what was made.",
        placement: "top",
      },
      {
        targetSelector: 'button[data-tour="add-done"]',
        advance: "click",
        waitForMs: 2500,
        title: "Done",
        body: "Click Done. Your new contact is in the list behind it.",
        placement: "top",
      },
      {
        // The page marks ONLY the contact this session just created, so this
        // resolves whatever they typed. If the create failed there's no marked
        // row and the runner stops — it never opens a stranger's record and
        // walks them into deleting it.
        targetSelector: 'button[data-tour="contact-menu"]',
        advance: "click",
        waitForMs: 2500,
        title: "Now open it back up",
        body: "Every row has a ... menu. On a person it is Open, See everything about this person, and Delete. Click ... on your new row.",
        placement: "left",
      },
      {
        targetSelector: 'button[data-tour="contact-open"]',
        advance: "click",
        waitForMs: 1500,
        title: "Open the record",
        body: "Click Open. Every contact opens into a full record: Overview, Activity, Notes, Lists, Tags and Delete. (Delete on the ... menu does the same job in one step; here we do it from inside the record.)",
        placement: "left",
      },
      {
        targetSelector: 'button[data-tour="contact-tab-delete"]',
        advance: "click",
        waitForMs: 2000,
        title: "Delete lives inside the record",
        body: "Tabs across the top hold everything about this person. Delete is deliberately last: the danger zone convention, so you never hit it by accident.",
        placement: "bottom",
      },
      {
        targetSelector: 'button[data-tour="contact-delete-confirm"]',
        advance: "click",
        waitForMs: 1500,
        title: "Remove the test record",
        body: "Click Delete contact. SPARK won't take your word for it: it checks what's linked to this person first and shows you before anything happens.",
        placement: "top",
      },
      {
        // Contact delete is TWO clicks: "Delete contact" only opens the
        // cascade-preview overlay. Without this step the exercise stopped on
        // that overlay, the contact was never actually deleted, and the copy
        // claiming "nothing is left behind" was untrue. Verified against the
        // DB: is_deleted stayed false until this step existed.
        targetSelector: 'button[data-tour="contact-delete-final"]',
        advance: "click",
        waitForMs: 2000,
        title: "Confirm, and it's gone",
        body: "This is the real delete. For a customer with jobs or invoices attached you'd see exactly what's linked right here before confirming: that check is why it's two clicks and not one. It's reversible from the trash for 30 days.",
        placement: "top",
      },
    ],
  },
  spark_contact_import: {
    body:
      "You already have a list somewhere: a spreadsheet, your phone, an old system. Map the columns once and SPARK skips duplicates instead of creating twins. This one page is usually the difference between a CRM that gets used and one that doesn't. Past your plan's contacts the import keeps the rows that fit and says so in the drawer (kept and held); held rows are not stored, so after you move up, import the same file again.",
  },
  spark_accounts: {
    body:
      "Companies group contacts under one business, so you see everyone you deal with at a firm together. Matters if you sell to businesses; safe to skip if you sell to households.",
    onPage: [
      {
        title: "New company",
        body:
          "Companies are made for you from your contacts' email domains. New company opens the add drawer on Business: the Business name, its Main contact (or leave it as not known yet), office phone and Billing email, billing address, one or several locations with a contact at each, and under More about this business the Website, Industry and Email domain. Contacts with an email at that domain link to it by themselves.",
        targetSelector: 'button[data-tour="new-company"]',
        placement: "bottom",
      },
      {
        title: "These look like businesses",
        body:
          "These look like businesses lists people records that are really companies: a first name that is the company, \"Stripe Customer\", \"New Inquiry\", a company typed with no company record. Each row says what will happen. Tick the right ones and press Make these businesses; the record keeps its id, so nothing linked to it moves, and Undo puts it back.",
        targetSelector: 'button[data-tour="companies-looks-like-business"]',
        placement: "bottom",
      },
      {
        title: "A company's page",
        body:
          "Click a company to open its page: Edit and Delete at the top, its numbers, roles (Add person makes a new contact there on the spot), locations, notes, activity, and Everyone at this company. Delete lists the people first and offers Delete the company and its people, or Company only; everything comes back from the trash for 30 days.",
        // D-TOUR768-CRM-STOP13 (29 Nov 2026): lights a company's name, the thing the words say to click.
        targetSelector: ".spark-table-row > td:first-child, [data-card-row]",
        placement: "bottom",
        whenMissing: "No companies here yet. Once you add one, click its row to open its page.",
      },
    ],
  },
  spark_lists: {
    title: "Lists vs Segments vs Tags: settled",
    body:
      "A LIST is a folder you fill by hand and it only changes when you change it. A SEGMENT is a rule that updates itself forever. A TAG is a sticky note on one person. Rule of thumb: tag the facts, segment the behavior, list the one-offs. Send on a list's row writes a campaign to exactly that list.",
    // D-PBP-S4-LISTS-DOC (29 Nov 2026): the row's Send button, which the tour never named.
    onPage: [
      {
        title: "Send on a list's row",
        body:
          "Send opens the campaign composer with this list as the recipients: write it, then Save draft, Schedule or Send now. Nothing goes out until you press one of those. An empty list's Send is greyed out and says Add contacts first.",
        targetSelector: '[data-tour="list-row-send"]',
        placement: "left",
        whenMissing: "No lists yet. Press New list, add people to it, and each list's row gets a Send button.",
      },
    ],
  },
  spark_segments: {
    body:
      "Write the rule once and it stays true: \"customers who haven't bought in six months\" is a segment you build today and mail every quarter without rebuilding. This is where a CRM starts paying you back.",
  },
  spark_contact_360: {
    body:
      "Everything about one person on a single screen: emails, jobs, invoices, notes, score. This is the page to open before you pick up the phone to someone.",
  },
  spark_health_score: {
    body:
      "A per-contact engagement score built from recency, activity and email behavior. Use it to spot who's cooling off while there's still time to do something about it.",
  },

  // ── Outreach ────────────────────────────────────────────────────────────
  spark_campaigns: {
    title: "Campaigns: one message to a group",
    body:
      "Pick who, write it, send or schedule. Because you organized first, you're mailing a segment that makes sense rather than blasting everyone. Start smaller than feels right: a good email to 200 engaged people beats a generic one to 2,000.",
    onPage: [
      {
        // 28 Nov 2026 (base structure): the header is the one every list page has.
        title: "+ New campaign, top right",
        body:
          "+ New campaign starts one: Email Basic (a quick text email), Email Studio (a designed, branded email) or SMS. Templates, the button beside it, opens your saved email layouts.",
        targetSelector: '[data-tour="new-campaign"]',
        placement: "bottom",
      },
      {
        title: "Email or SMS, the status pills and search",
        body:
          "Email and SMS split your campaigns by channel. All, Draft, Ready and Archived show how many campaigns each has; click one to see only those. The search box finds a campaign by its name or subject. Click Name, Status or Last sent at the top of the list to sort it; past 25 campaigns the list goes onto pages with Previous and Next.",
        targetSelector: '[data-tour="campaign-status-pills"], [data-tour="new-campaign"]',
        placement: "bottom",
      },
      {
        title: "Status: Draft, Ready, Archived",
        body:
          "Each campaign is Draft (still being written; opening it opens the composer), Ready (finished, or already sent; anything that went out is never Draft) or Archived (put away, with Restore to bring it back). Used by names any journey that sends it.",
        targetSelector: '[data-tour="campaign-status"], [data-tour="new-campaign"]',
        placement: "bottom",
      },
      {
        title: "Open a Ready campaign: its window",
        body:
          "A Ready or Archived campaign opens its window. Totals adds up every send: sent, delivered, bounced, opened, clicked, replied, unsubscribed. Sends lists each send, newest first; open one to see its people. What went out keeps the exact copy each send used. Revisions lists every save. The header has the status buttons (Mark ready, Archive, Back to draft, Restore) and Edit, which opens the composer.",
        targetSelector: '[data-tour="campaign-status"], [data-tour="new-campaign"]',
        placement: "bottom",
      },
      {
        title: "This is your open rate",
        body: "The share who actually opened it. For most small businesses 20–30% is healthy; under 15% usually means the subject line didn't earn the click, or you're landing in spam. Watch the trend across campaigns: one bad subject is noise, three in a row is a pattern.",
        targetSelector: '[data-tour="campaign-open-rate"]',
        placement: "left",
      },
      {
        title: "A/B test the subject line",
        body:
          "In the composer, switch on A/B test the subject line, type Subject B, pick the winner by clicks (the default, because Apple Mail inflates open counts) or by opens, and pick the test group. After the wait you set (4 hours unless you change it), the test picks its winner and sends it to everyone else, and Results says what happened. A small list gets a warning; you can still test.",
        targetSelector: '[data-tour="campaign-ab-badge"], [data-tour="new-campaign"]',
        placement: "bottom",
      },
      {
        title: "How an A/B test ends",
        body:
          "A test set to finish by itself picks its winner after the wait you chose and sends it to the people who were held back; then Results says what happened, for example B won on clicks with both rates and how many people got it, or Too close to call, with A (your first email) sent to everyone else. A test not set to finish by itself waits for you to press Declare on the A/B Tests page. A test needs about 1,000 people per email before the result means much: a smaller list gets a warning in the composer, and you can still test.",
        targetSelector: '[data-tour="campaign-ab-badge"], [data-tour="new-campaign"]',
        placement: "bottom",
      },
      {
        // 23 Oct 2026: the AI Writer's page is gone; its writing is in the composer.
        title: "Write with AI",
        body:
          "In the composer, Write with AI sits beside the subject, the body and a text message. Say in a sentence what you want and it writes the email (subject and preview line too), suggests five subject lines from the email you wrote, or rewrites yours shorter, warmer or more persuasive; Put mine back undoes it. Email Studio has it beside the subject and each text block. It uses your AI and agent usage; read the draft before you send it.",
        // D-TOUR768-CRM-STOP24 (29 Nov 2026): Write with AI when the campaign window is open, else the button that opens it, saying so.
        targetSelector: '[data-ai-write], [data-tour="new-campaign"]',
        placement: "bottom",
        whenMissing: "Write with AI is inside the campaign window, which is not open now. + New campaign opens it, and so does a campaign's row.",
      },
    ],
    doIt: [
      {
        targetSelector: 'button[data-tour="new-campaign"]',
        advance: "click",
        title: "Start a campaign",
        body: "Click New campaign. Nothing sends until you explicitly tell it to: we're stopping at draft.",
        placement: "bottom",
      },
      {
        // The composer opens on a channel picker, and the compose fields don't
        // render until a channel is chosen — so this step is load-bearing, not
        // decorative. Skipping it stalled the whole exercise.
        targetSelector: 'button[data-tour="campaign-channel-email"]',
        // N-HELP-RING-SETTLE / PBP-15 (28 Nov 2026): the card sat on the other two channels the words name.
        keepClear: '[data-tour="campaign-channel-studio"], [data-tour="campaign-channel-sms"]',
        advance: "click",
        waitForMs: 2500,
        title: "Email Basic, Email Studio or text message?",
        body: "Pick Email Basic. The choice changes what you write next: Email Basic is a quick text email with a subject line, Email Studio (Pro) designs a branded email, SMS is one short message. You can't switch between email and text later, so this is the one decision to make deliberately.",
        placement: "bottom",
      },
      {
        targetSelector: 'input[data-tour="campaign-name"]',
        advance: "input",
        waitForMs: 2500,
        title: "Name it (internal only)",
        body: "Recipients never see this; it's how you'll recognize it in six months. Call it anything: we're deleting this one at the end.",
        placement: "right",
      },
      {
        targetSelector: 'input[data-tour="campaign-subject"]',
        advance: "input",
        title: "Subject line",
        body: "This decides whether the rest gets read. Type {{ to insert a merge tag like their first name: it fills per person automatically.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="campaign-ab"]',
        advance: "next",
        title: "A/B test the subject line (just look)",
        body: "Switching this on tests two subject lines. Test group is how much of the list takes part (the rest wait for the winner), Winner is the email with more picks Clicks or Opens, and After the hours you set, the test picks the winner and sends it to everyone else on its own. A small list gets a Your list is small card with Send one email to everyone or Test anyway. Leave it off for this practice: nothing is sent.",
        placement: "right",
      },
      {
        targetSelector: 'button[data-tour="save-campaign"]',
        advance: "click",
        title: "Save as a draft",
        body: "Click Save draft. Saved, not sent. Re-open it any time to pick the list, check it and send or schedule it when you're ready.",
        placement: "top",
      },
      {
        // The page marks ONLY the draft this session just created, so this
        // resolves whatever the user named it and can never point at another
        // campaign. If the save failed there's no marked row and the runner
        // stops instead of guessing.
        // tr or, on a phone, the row's card (28 Nov 2026: the list is the shared table).
        // 8 s: reading every page of campaigns after the save can take longer than
        // 2.5 s, and the step said it could not find the new row while it was on its way.
        targetSelector: '[data-tour="campaign-open"]',
        advance: "click",
        waitForMs: 8000,
        title: "There it is: open it back up",
        body: "Your new draft is highlighted in the list. Click it to go back in: everything stays editable right up until you send.",
        placement: "bottom",
      },
      {
        targetSelector: 'button[data-tour="campaign-delete"]',
        advance: "click",
        waitForMs: 2000,
        title: "And tidy it away",
        body: "Delete draft sits bottom-left, away from Send now on purpose. It only ever appears on drafts: once a campaign has gone out you can't delete it, because its results are part of your reporting.",
        placement: "top",
      },
      {
        targetSelector: 'button[data-tour="campaign-delete-confirm"]',
        advance: "click",
        waitForMs: 1500,
        title: "Confirm, and we're done",
        body: "A Just checking window asks first. Click Delete draft (Keep it goes back). That's the full loop: created, saved, reopened and removed, with nothing left behind and nothing ever sent.",
        placement: "top",
      },
    ],
  },
  spark_newsletter: {
    body:
      "Your recurring newsletter, issue by issue, built in Newsletter Studio. Write an issue, Publish it, and the schedule sends it to your email list and posts it on your website, or you send it yourself. Different rhythm from campaigns: a newsletter is a habit your audience expects, which is what makes it the most durable channel you own.",
    onPage: [
      {
        title: "The header: settings, schedule, new issues",
        body:
          "Newsletter settings says where it goes and to whom. Schedule shows when issues go out by themselves (none means you send them yourself). + New post writes the next issue as a post on your website's Newsletters page. + Website post starts an issue from a post on your website. + New issue starts a new one, email first.",
        targetSelector: '[data-tour="newsletter-new-issue"]',
        placement: "bottom",
      },
      // Newsletter from a post (approved 17 Nov 2026): the issue written as a post in Website Studio.
      {
        title: "+ New post: write the issue as a post",
        body:
          "+ New post opens Digital Presence → Website → Posts on your Newsletters page and sets up a new post there: its Category and Tags start with Newsletter settings' own. It opens in Website Studio, where every post is written. Every post on that page is an issue: its email is made from the post for inboxes (one column, your logo, pictures at full address, a Read it on our website button) and follows the post until you change the email here. Save draft keeps the issue a Draft; Publish with the newsletter puts the post on your live website now and the issue in the queue, so the email goes at its time.",
        targetSelector: '[data-tour="newsletter-new-post"]',
        placement: "bottom",
      },
      {
        title: "Newsletter settings",
        body:
          "Where it goes: Email only, Website only or Both. Email list: who gets the email (the list named Newsletter is picked first). On your website: the Category and Tag every newsletter post gets; on a website built in Website Studio, each issue is a post on your Newsletters page (Website → Posts) and shows at your next Publish. Reminders: a nudge some hours before a scheduled send when nothing is published yet.",
        targetSelector: '[data-tour="newsletter-settings"]',
        placement: "bottom",
      },
      {
        title: "Schedule",
        body:
          "Pick None (send manually), Weekly, Every other week, Monthly or Custom, then the Website post at and Email at times, in your business's own clock. Each time, the oldest published issue that hasn't been sent goes.",
        targetSelector: '[data-tour="newsletter-schedule"]',
        placement: "bottom",
      },
      {
        title: "Status and Goes out",
        body:
          "Status is Draft (still being written), Published (approved and waiting in the schedule's queue) or Sent. Goes out shows the website time and the email time of the slot a published issue will take, Not published for a draft, or Sent with the date.",
        // The first issue's Status (it lit the row's ... button; fifth pre-walk pass, 27 Nov 2026).
        targetSelector: '[data-tour="newsletter-status"], [data-tour="newsletter-row-menu"], [data-tour="newsletter-new-issue"]',
        placement: "left",
      },
      {
        title: "An issue's ... menu",
        body:
          "Open opens the issue in Newsletter Studio (an issue written as a post reads Open (the email), with Open the post beside it for Website Studio). Send me a test mails it to you. Send now sends it to your list now, whatever the schedule, and asks first: an email cannot be taken back. Post to my website now puts it live on your website. Back to draft takes a published issue out of the queue. Delete, in red, asks first. A row that says The post changed after you edited the email has Refresh from the post: the email is made from the post again.",
        targetSelector: '[data-tour="newsletter-row-menu"], [data-tour="newsletter-new-issue"]',
        placement: "left",
      },
      {
        title: "Writing an issue: Save draft or Publish",
        body:
          "+ New issue opens the start screen every studio has: pick a template (ready-made issues, your saved templates, or a past issue as a copy) or start blank. Nothing reopens by itself: an issue you saved is in the list, and opens from there.",
        targetSelector: '[data-tour="newsletter-new-issue"]',
        placement: "bottom",
      },
      ...(STUDIO_OFFERED_WIDGETS ? [{
        title: "More widgets in Newsletter Studio",
        body: "The widget list has Product cards (what you sell, with Add from my shop), Custom field (one detail, such as Contact: first name with words before and a fallback, filled in for each person who gets the email), Posts, Book now, Icon, Icon box, Price table, Price list and Raw HTML. Click a tile to add it; a Book now with no booking address stays out of the sent email.",
        // D-TOUR768-CRM-STOP33 (29 Nov 2026): the widget list when Newsletter Studio is open, else + New issue, saying where the list is.
        targetSelector: '[data-tour="ds-widgets"], [data-tour="newsletter-new-issue"]',
        placement: "bottom" as const,
        whenMissing: "The widget list is inside Newsletter Studio, which is not open now. + New issue opens it, and so does an issue in the list; the widgets are on its left.",
      }] : []),
    ],
    doIt: [
      {
        targetSelector: '[data-tour="newsletter-settings"]',
        advance: "click",
        title: "Open Newsletter settings",
        body: "Click Newsletter settings. We'll look, change nothing, and close it.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="newsletter-settings-window"]',
        advance: "next",
        waitForMs: 2000,
        title: "Where it goes, and to whom",
        body: "Where it goes picks Email only, Website only or Both. Email list is who gets the email. Category and Tag go on every website post. Reminders warn you before a scheduled send when nothing is published. Press Cancel to close without changing anything, then Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="newsletter-schedule"]',
        advance: "click",
        waitForMs: 2000,
        title: "Open the schedule",
        body: "Click the Schedule button. It shows your schedule in words, or none.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="newsletter-schedule-window"]',
        advance: "next",
        waitForMs: 2000,
        title: "When issues go out by themselves",
        body: "Pick None (send manually), Weekly, Every other week, Monthly or Custom, and the times. Each time, the oldest published issue that hasn't been sent goes. Press Cancel to keep your schedule as it is, then Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="newsletter-new-post"]',
        advance: "next",
        waitForMs: 2000,
        title: "Or write it as a post",
        body: "+ New post writes the next issue as a post on your website's Newsletters page, in Website Studio; its email is made from the post. This practice doesn't press it. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="newsletter-new-issue"]',
        advance: "click",
        waitForMs: 2000,
        title: "Start an issue",
        body: "Click + New issue. Nothing is saved or sent yet.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="template-library-blank"]',
        advance: "next",
        waitForMs: 3000,
        title: "Pick a template or start blank",
        body: "Newsletter Studio opens on the same start screen every studio has: Start from an empty issue (this card), or pick a template and press Load: Monthly newsletter, the ready-made issues, your saved templates, or a past issue as a copy (Your templates). It opens in the Design Studio: widgets on the left, the issue in the middle, its settings on the right. Save draft keeps it a draft; Publish puts it in the schedule's queue. + Website post starts from a post on your website instead. To leave now, press Cancel: nothing was made." + (STUDIO_OFFERED_WIDGETS ? " Once an issue is open, Search widgets finds Custom field, Product cards, Posts, Book now, Icon, Icon box, Price table and Raw HTML; this practice does not open one." : ""),
        placement: "bottom",
      },
    ],
  },
  spark_conversations: {
    title: "Conversations: the ones that never became a lead",
    body:
      "Somebody texting “hi”, or opening the chat bubble and typing before they say what they want, is not a lead yet, and until this page existed there was nowhere they showed up. Everything is here: texts, calls, voicemails and website chats, whether or not they turned into anything.",
  },
  spark_deliverability: {
    title: "Deliverability: check this before your first send",
    body:
      "Send from an unauthenticated domain and mailbox providers quietly file you under spam: you never see a bounce, just silence. Authenticating is one-time and protects every campaign you'll ever send. Keep bounces under 2% or providers throttle everything, not just the bad addresses.",
  },

  // ── Capture ─────────────────────────────────────────────────────────────
  spark_forms: {
    title: "Forms: the fix for the #1 reason CRMs get abandoned",
    body:
      "Manual data entry is what kills CRMs. A form on your website drops straight into Contacts, tagged and timestamped, while you're asleep. Build it once and your CRM starts feeding itself instead of waiting on you.",
  },
  spark_form_builder: {
    body:
      "Build the form field by field. Ask for the least you can get away with: every extra field measurably costs you submissions, and you can always learn the rest later.",
  },
  spark_landing_pages: {
    body:
      "Standalone pages for a specific offer, with no nav to wander off into, built in Landing Page Studio (the same Design Studio as every studio). Pair one with a campaign when you want a single action rather than a browse.",
    onPage: [
      {
        title: "Your landing pages",
        body:
          "Each row is a page: its address, Draft or Published, its views and the forms sent on it. Click a row to open it in Landing Page Studio. A live one has a View link.",
        // The first page's row (it lit the + New page button; fifth pre-walk pass, 27 Nov 2026). No page yet: the button.
        targetSelector: '[data-tour="landing-page-row"], [data-tour="landing-new-page"]',
        placement: "bottom",
      },
      {
        title: "+ New page",
        body:
          "Name the page and its address, then Landing Page Studio opens on the start screen every studio has: pick a template or start blank. Save draft keeps it; Publish puts it live and asks first.",
        targetSelector: '[data-tour="landing-new-page"]',
        placement: "bottom",
      },
      ...(STUDIO_OFFERED_WIDGETS ? [{
        title: "More widgets in Landing Page Studio",
        body: "The widget list has Off-canvas, Posts carousel, Product cards, Product line items, Custom field and Login, and a Carousel's slides can hold widgets. Posts shows your posts on the page. From the older page builder: Book now, OLIVER invoice, Pay button, Text path, Table of contents, Facebook page and embed, Hotspot and Price list. Click a tile to add it; a widget with nothing in it yet stays off the published page.",
        // D-TOUR768-CRM-STOP44 (29 Nov 2026): the widget list when Landing Page Studio is open, else a page's row or + New page.
        targetSelector: '[data-tour="ds-widgets"], [data-tour="landing-page-row"], [data-tour="landing-new-page"]',
        placement: "bottom" as const,
        whenMissing: "The widget list is inside Landing Page Studio, which is not open now. A page in the list opens it, and so does + New page; the widgets are on its left.",
      }] : []),
    ],
    doIt: [
      {
        targetSelector: '[data-tour="landing-new-page"]',
        advance: "click",
        title: "Start a page",
        body: "Click + New page. We'll name it and look at the start screen; nothing goes live.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="template-library-blank"]',
        advance: "next",
        waitForMs: 6000,
        title: "Pick a template or start blank",
        body: "After Create it and start building, Landing Page Studio opens here: click a template and press Load, or press Start from an empty page. In the studio, Save draft keeps it and Publish puts it live (it asks first). Press Next to finish." + (STUDIO_OFFERED_WIDGETS ? " In the studio, Search widgets finds Off-canvas, Posts, Product cards, Custom field and Login; this practice does not open it." : ""),
        placement: "top",
        whenMissing: "Type an address and a name, click Create it and start building, then press Next.",
      },
    ],
  },
  spark_qr_codes: {
    body:
      "Trackable codes for vans, flyers and business cards. The tracking is the point: it tells you whether the physical spend actually produced anything.",
  },

  // ── Workflow & Automations ──────────────────────────────────────────────
  spark_tasks: {
    body:
      "A task is a short set of steps you save once and reuse. Make one here, then pick it in a Call task step. The gap between a good CRM and a shelf-ware one is usually here.",
  },
  spark_journey_builder: {
    body:
      "Your workflows: steps that run for each person on their own, branching on what they do: opened but didn't click, clicked but didn't book. Start from a template (welcome new contacts, nudge quiet contacts, win back past customers, birthday greeting) or with a two-step workflow; big workflows built on day one rarely survive contact with real customers. " +
      "In the builder the steps on the left are grouped by what they do: Triggers can start a workflow a few days before or after a job, booking or invoice date, Conditions can ask about a field, your business hours, a plan or a review's stars, Messages can send a text or notify you, People and records can add a note, a list, a deal or a service request, Agents can ask SPARK, OLIVER or ARION to draft a campaign, a reply or posts, and Timing and control can wait for a date on the record or start another workflow.",
    onPage: [
      {
        title: "New workflow, or Start from a template",
        body:
          "New workflow opens the builder on a Trigger card and an End card. Start from a template gives you a working one, paused, to change before you switch it on.",
        targetSelector: "[data-flows-new], [data-flows-templates]",
        placement: "bottom",
      },
      {
        title: "The workflow for new leads",
        body:
          "The lead workflow emails your new leads and fills your Call list. Start from a template lists it with the others (today it is called New leads, weekly outreach): on its schedule it sends new leads your first email, waits, checks who opened or clicked, tags them and puts the interested ones on your Call list, then sends the next email to anyone not called or booked. Press Use this and it is made paused, so nothing goes out until you switch it on.",
        // D-TOUR768-CRM-STOP49 (29 Nov 2026): the Lead Journey row when there is one (the words name it), else Start from a template.
        targetSelector: "[data-flow-lead], [data-flows-templates], [data-flows-new]",
        placement: "bottom",
        whenMissing: "No lead workflow here yet. Lead Gen setup makes one (Settings, the gear, SPARK, Senders), or Start from a template lists New leads, weekly outreach.",
      },
      {
        title: "Each row: Active or Paused",
        body:
          "Each workflow row shows how many people are in it now, how many finished, its version, and Active or Paused. Click a row to open it in the builder.",
        targetSelector: "[data-flow-row], [data-flows-new]",
        placement: "bottom",
      },
      {
        title: "Trigger: what starts it",
        body:
          "The Trigger card says in words when it runs, for example When this runs: every Tuesday at 9:00 AM, or every Tuesday, Wednesday and Thursday. Click it to change it, or pick a different trigger under Triggers on the left: On a schedule (the days and time, who enters, how many people each run), something that happens (a tag is added, a form comes in, a booking is confirmed), or people you add yourself.",
        // D-TOUR768-CRM-STOP51..55 (29 Nov 2026): a builder card when the builder is open, else a workflow row, saying where it is.
        targetSelector: `[data-flow-trigger], ${FLOW_ROW}`,
        placement: "right",
        whenMissing: IN_BUILDER,
      },
      {
        title: "Send a campaign: pick the email",
        body:
          "A Send a campaign step sends an email campaign to each person. Click the step and pick which campaign it sends; a new step has none picked yet, and Check lists it as missing. Write the emails first under Outreach, Campaigns.",
        targetSelector: `[data-step-key="spark.send_campaign"], ${FLOW_ROW}`,
        placement: "bottom",
        whenMissing: IN_BUILDER,
      },
      {
        title: "Condition: If yes, If no",
        body:
          "A Condition asks a question and sends people one way or the other. After an email, read The last email sent: Opened or clicked, and set Decide after 2 days so people have time to open it. A blank way goes to the End.",
        targetSelector: `[data-step-key="global.condition"], ${FLOW_ROW}`,
        placement: "bottom",
        whenMissing: IN_BUILDER,
      },
      {
        title: "Wait, and the one End",
        body:
          "Wait holds each person for days, hours or minutes, or until a weekday and time. Every path finishes at the one End card; exit tags such as replied or booked take a person straight out.",
        targetSelector: `[data-step-key="global.wait"], [data-step-key="global.end"], ${FLOW_ROW}`,
        placement: "bottom",
        whenMissing: IN_BUILDER,
      },
      {
        title: "Ask me first, Check and Switch on",
        body:
          "Click an empty part of the canvas for the workflow's settings: its Name, whether someone can go through it more than once, and Ask me before each day's emails go out (the day's sends wait in History until you approve them). Check lists anything missing; Save keeps your changes; Switch on saves, checks and starts; Pause stops it; History shows each person step by step.",
        targetSelector: `[data-flow-settings], ${FLOW_ROW}`,
        placement: "bottom",
        whenMissing: IN_BUILDER,
      },
    ],
    doIt: [
      {
        targetSelector: "[data-flows-templates]",
        advance: "click",
        title: "Open the templates",
        body: "Click Start from a template. Looking makes nothing.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-flows-template-list]",
        advance: "next",
        waitForMs: 4000,
        title: "Find the workflow for new leads",
        body: "Each template says what it does. The one for new leads (New leads: weekly outreach on today's list) emails new leads, checks who opened or clicked, and fills your Call list. Use this makes a copy, paused, so nothing sends until you switch it on. Read it, then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-flows-new]",
        advance: "click",
        title: "Or start a blank one",
        body: "Click New workflow. A box asks for its name; nothing is made until you press Create.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-flows-list]",
        advance: "next",
        waitForMs: 2000,
        title: "Name it, or Cancel",
        body: "Type a name and press Create to open the builder, paused: click the Trigger card, add steps from the left, press Check, then Switch on when it is right. For practice, press Cancel and nothing is made.",
        placement: "bottom",
      },
    ],
  },
  spark_ab_tests: {
    title: "A/B tests: two emails, one winner, sent to the rest",
    body:
      "Send two subject lines to slices of your list and let the winner go to the rest. Test one thing at a time or you learn nothing from the result. When a test is set to finish by itself, it waits the hours you chose, picks the winner (clicks by default) and sends it to everyone who was held back, then tells you how it went.",
  },
  spark_approvals: {
    title: "Approvals: what waits for your OK",
    body:
      "Anything that waits for a person before it goes out lands here: a workflow's day of emails when that workflow is set to ask you first, and campaigns or posts that need a second look. Open one to see exactly what would go out, then Approve or Decline.",
  },
  spark_anomaly_alerts: {
    body:
      "Rules that watch for things going wrong on their own: bounce spikes, sudden drops, webhook failures. It's the smoke alarm rather than the dashboard.",
  },
  spark_templates: {
    body:
      "Reusable email and SMS layouts. An email template opens in Email Studio, the same Design Studio as every studio, on its own settings (name, category, who it comes from) and the start screen for a new one. The first email is slow; saved as a template, every one after starts at eighty percent done.",
  },
  spark_audience_sync: {
    body:
      "Makes a hashed file of a group of your contacts that you upload to Google Ads or Meta yourself. Useful once your segments are trustworthy; before that it just spends money faster.",
  },

  // ── Leads (Lead Inbox, Find leads, Lead sources) and Sales (Deals,
  // Pipelines, Proposals): the Sales & Leads menu, approved 2 Nov 2026 ───────
  spark_lead_inbox: {
    title: "Lead Inbox: every new lead, before it becomes a contact",
    body:
      "People and businesses who might buy from you, in one queue: website forms, chats, texts, calls, and the businesses a lead search found. Each one is scored hot, warm or cold with a sentence saying why, and on SPARK Pro each business lead also says whether it is a fit: Strong fit, Maybe, Not a fit or Not checked. The score counts the fit, so a low score is never a Strong fit. Work it daily: how fast you answer is the strongest sign of whether you win the job.",
    // Wave 5 (design decisions 28 Nov 2026, RR-k1): Hot / Warm / Cold and search on the page, the rest
    // behind Filters; one line with Details in place of three banners; Suppressed Domains, Territories
    // and Billing behind Lead settings; the lead's window has the standard footer. Words checked against
    // src/pages/spark/SparkLeadInboxPage.tsx and src/lib/leadInboxView.ts, 29 Nov 2026.
    onPage: [
      {
        title: "One line about your inbox",
        body:
          "How many leads you have out of your room, how many are new since your last visit, and what the last lead run delivered. Details opens the whole story: the room left with Move cold leads, the monthly re-score, and the last run's skipped businesses.",
        targetSelector: "[data-tour='lead-summary'], [data-tour='lead-tab-inbox']",
        placement: "bottom",
      },
      {
        title: "Hot, Warm, Cold, and Filters",
        body:
          "The pills show the hot, warm or cold leads, with how many of each (without scoring: Verified and Not verified). Search finds a business, domain or email. Filters opens the rest: verified, source, lifecycle status, fit and flagged for review; it says how many are set. Export downloads the leads you see as a spreadsheet.",
        targetSelector: "[data-tour='lead-band-pills'], [data-tour='lead-filters'], [data-tour='lead-tab-inbox']",
        placement: "bottom",
      },
      {
        title: "Act on a row, or on many",
        body:
          "Open a row for the lead's own window: notes, tags, the chat, and Add to call list; its foot has Move to contacts, Modify lifecycle, and Suppress domain and Dismiss on the left. Tick several rows and the bar above the list offers Move to contacts, Modify lifecycle and Add to call list for all of them at once.",
        targetSelector: "[data-bulk-bar], [data-tour='lead-row-menu'], [data-tour='lead-tab-inbox']",
        placement: "bottom",
      },
      {
        title: "New B2B Lead Run finds new businesses",
        body:
          "Pick the kinds of business, the cities and how far out, and the run finds businesses with the people and emails at each one. Leads come out of your monthly allowance; a run that asks for more than you have left is stopped before it starts, and nothing is ever charged automatically.",
        targetSelector: "[data-tour='lead-new-run']",
        placement: "bottom",
      },
      // D-PBP-S4-LEADINBOX-DOC (29 Nov 2026): the header's Conversations button and Lead Use Terms link.
      {
        title: "Conversations and Lead Use Terms",
        body:
          "Conversations opens CRM & Marketing → Outreach → Conversations: texts, chats and calls from people who have not become a lead yet, like someone who only texted hi. Lead Use Terms opens on our website: how leads are found, what you may do with them, and the rules for contacting them.",
        targetSelector: "[data-tour='lead-conversations'], [data-tour='lead-use-terms']",
        placement: "bottom",
      },
      {
        title: "Lead settings",
        body:
          "Lead settings opens Suppressed Domains (businesses and addresses you never want as leads), Territories (who owns which area) and Billing (what each lead search cost, with its invoice).",
        targetSelector: "[data-tour='lead-settings']",
        placement: "bottom",
      },
      {
        title: "Saved Searches run again with one click",
        body:
          "The Saved Searches tab keeps the searches you saved. Click one to open it filled in, change anything, and run it, or press Run again. Each run has its own page showing its progress; when the search is complete it brings you back here to the new rows.",
        // D-TOUR768-CRM-STOP64 (29 Nov 2026): the Saved Searches tab, on screen at every width.
        targetSelector: '[data-tour="lead-tab-saved"]',
        placement: "bottom",
        whenMissing: "Saved Searches shows once your business can run lead searches.",
      },
      // 18 Nov 2026: the lead fit check (approved mockup screens 1 and 2).
      {
        title: "Is it a fit? The Fit column and chips",
        body:
          "On SPARK Pro the Fit column sits right after Score: Strong fit (green), Maybe (amber), Not a fit (gray) or Not checked. Point at a pill for the reasons. The Fit chips under Filters (All, Strong fit, Maybe, Not a fit, Not checked) show only those leads, with how many of each, and clicking the Fit heading puts Strong fit first. A free check runs on every new business lead with a website; homeowner leads get no verdict. The score counts the fit: a Strong fit adds 10 points and is never scored below Warm, Maybe and Not checked change nothing, and Not a fit is held at cold. Point at a score to see what the fit did to it.",
        targetSelector: "[data-lead-fit-chips], [data-tour='lead-tab-inbox']",
        placement: "bottom",
      },
      // 19 Nov 2026 (SPEC_LEAD_SCORE_INCLUDES_FIT_2026-11-17, Gate B): the score's four parts and what the fit did.
      {
        title: "The score and its four parts",
        body:
          "Point at a score. It reads the cap first when there is one, then the score, what the fit did to it (Fit: Strong fit. That adds 10 points.), then its four parts: Match (does the business match your search; a Strong fit's 10 points land here), Reachability (can you reach the right person), Place (is it in your area) and Freshness (how recent the facts are). Hot is 80 and up, Warm 55 to 79, Cold under 55.",
        targetSelector: "[data-tour='lead-score']",
        placement: "right",
        whenMissing: "No scores yet: your Lead Inbox has no business leads. Once a lead run delivers some, point at a lead's score.",
      },
      {
        title: "Check fit reads a little more of their website",
        body:
          "Check fit reads up to 3 more pages of the business's own website (About, Team, Careers) and answers your strong fit questions, each with the sentence or link it came from. Use it from a row's menu, or tick rows and press Check fit in the bar: it says the cost first (about half a cent a lead), at no charge to you. Open a lead to see Is it a fit? on its Overview: the verdict, Why, What their website shows, and a line to open the call with, with Copy.",
        targetSelector: "[data-bulk-bar], [data-tour='lead-row-menu']",
        placement: "bottom",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="lead-tab-inbox"]',
        advance: "next",
        title: "The Lead Inbox tab",
        body: "Every new lead is a row here, scored hot, warm or cold with the reason. A row's menu has Move to contacts, Make a deal, Add to call list and Modify lifecycle. Tick several rows and a bar above the list offers Move to contacts, Modify lifecycle and Add to call list.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-filters"]',
        advance: "click",
        title: "Open Filters",
        body: "Click Filters. Verified, Source, Lifecycle status, Fit and Flagged for review open under it; nothing changes until you pick one.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-lead-fit-chips], [data-tour="lead-filters-panel"], [data-tour="lead-tab-inbox"]',
        advance: "next",
        title: "Is it a fit?",
        body: "On SPARK Pro, the Fit column after Score says Strong fit, Maybe, Not a fit or Not checked; point at a pill for the reasons. Click a Fit chip (Strong fit, say) to see only those leads, then All to see everyone. To read more of a business's website, open a row's menu and press Check fit, or tick rows and press Check fit in the bar (it says the cost first, at no charge to you). The score counts the fit: a Strong fit adds 10 points and is never scored below Warm, and Not a fit is held at cold; point at a score to read it. For practice, just look.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-score"], [data-tour="lead-tab-inbox"]',
        advance: "next",
        title: "Read a score",
        body: "Point at a lead's score. The hover says what the fit did to it, then its four parts: Match (does it match your search), Reachability, Place and Freshness. Open the lead for the same four as tiles under Score. For practice, just look.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="lead-tab-saved"]',
        advance: "click",
        title: "Open Saved Searches",
        body: "Click Saved Searches. (No tab? It shows once your business has a Leads package.)",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-tab-saved"]',
        advance: "next",
        waitForMs: 2000,
        title: "Run a search again",
        body: "Click a saved search to open it filled in, change anything and run it; Run again runs it as it was saved. For practice, just look.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-tab-inbox"]',
        advance: "click",
        title: "Back to the Lead Inbox",
        body: "Click Lead Inbox.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-settings"]',
        advance: "click",
        title: "Open Lead settings",
        body: "Click Lead settings. Suppressed Domains, Territories and Billing open in one window.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-settings-title"], [data-tour="lead-settings"]',
        advance: "next",
        waitForMs: 2000,
        title: "Suppressed Domains, Territories and Billing",
        body: "Each is a tab in this window, with its (?) for what it does. For practice, change nothing: close the window with Close, then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-new-run"]',
        advance: "next",
        waitForMs: 2000,
        title: "New B2B Lead Run starts a new search",
        body: "When you are ready for your first run, click New B2B Lead Run: pick your Business Categories, the Location (state, cities, radius), the Max leads, then Start Search. The page says a search uses the leads you have and is never charged; Save this search keeps it for next time.",
        placement: "bottom",
      },
    ],
  },
  spark_call_list: {
    title: "Call list: who to call, hottest first",
    body:
      "The people to call today: calls your workflows asked for and people you added by hand, hottest first. Each row has the phone number, why now (they opened or clicked), the latest note, and five buttons for how the call went. On SPARK Pro a lead's row also shows its Fit beside the score and, when there is one, the line to open the call with under the phone number.",
    onPage: [
      {
        title: "The five outcome buttons",
        body:
          "Called and Not interested finish the call. Left a message keeps it on your list. Call later tries again in two days. Booked finishes it and moves their lifecycle status forward. Every button adds a tag of the same name, so the workflow that asked for the call knows what happened.",
        // D-TOUR768-CRM-STOP35 (29 Nov 2026): all five buttons, not the first one.
        targetSelector: "[data-call-outcomes], [data-call-list]",
        placement: "left",
      },
      {
        title: "Filters and Sort by",
        body:
          "Narrow the list by workflow, saved search, score, lifecycle status, due day, priority or tag, and sort by Score, Due date or Last engagement. On a phone they sit behind one Filters button that says how many are set. They stay in the page address, so a bookmark opens the same view.",
        // D-PHONE390-CALLLIST tour (29 Nov 2026): on a phone the filters are folded; the Filters button is lit (the folded panel is not drawn).
        targetSelector: "[data-call-filters-button], [data-call-filters]",
        placement: "bottom",
      },
      {
        title: "Click a person to open their window",
        body:
          "A row opens the person's own window, a contact's or a lead's, so you can add a note or a tag while you are on the phone.",
        // D-TOUR768-CRM-STOP37 (29 Nov 2026): lights a call's row.
        targetSelector: '[data-call-task], [data-tour="call-list-empty"]',
        placement: "bottom",
        whenMissing: "No calls to make yet, so there is no row to click. A row shows here once someone is on your Call list.",
      },
      // 18 Nov 2026: the lead fit check (approved mockup screen 4).
      {
        title: "Fit and the line to open the call with",
        body:
          "A lead checked for fit shows Strong fit, Maybe, Not a fit or Not checked beside its score; point at it for the reasons. Under the phone number, Open the call with gives you one line built from what their own website says. The Fit filter shows only the leads with that fit. The score already counts the fit, so a Strong fit is never cold and a Not a fit is never hot.",
        targetSelector: "[data-call-opener], [data-call-fit], [data-call-list]",
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: "[data-call-filters-button], [data-call-filters]",
        advance: "next",
        title: "Narrow the list",
        body: "On a phone, press Filters to open them. Pick a value in any filter: Workflow, Source or saved search, Score, Lifecycle status, Due, Priority, Tag or Fit (Fit shows once a lead has been checked). Clear filters puts it back. Try one, then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-call-sort]",
        advance: "next",
        title: "Sort by",
        body: "Sort by Score, Due date or Last engagement. The hottest person is on top by default.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-call-outcome], [data-call-list]",
        advance: "next",
        title: "After a real call, press how it went",
        body: "Called, Left a message, Call later, Not interested or Booked. Each one tags the person, so only press it after a real call; for practice, leave them alone. Click a row any time to open the person and add a note.",
        placement: "left",
      },
    ],
  },
  // Leads > Find leads (the lead search's catalog key; the row's id is spark_find_leads).
  spark_leadgen_new: {
    title: "Find leads: search for new businesses to contact",
    body:
      "New B2B Lead Search and your Search profiles, in one page. Pick the kinds of business, the cities and how far out, see what the search will do before it runs, and save a search to run again. The leads land in your Lead Inbox. It comes with a SPARK Leads package; without one, this page says what a package adds and what it costs.",
    onPage: [
      {
        title: "New search and Search profiles",
        body:
          "New search is the lead search itself, with the live preview on the right. To run a search again, open Lead Inbox, Saved Searches and click Run again. Search profiles keeps the profiles you set up. A search uses the leads you have and is never charged.",
        targetSelector: "[data-find-leads-tab], [data-leads-plan-card], [data-find-leads-refused], .spark-page",
        placement: "bottom",
      },
      // 18 Nov 2026: the strong fit questions (approved mockup screen 3, the global version).
      {
        title: "Strong fit questions (up to five)",
        body:
          "Under Who is a good customer?, after your two ideal customer questions, write up to five plain yes/no questions about the business you want to sell to, and mark each one Must have, Nice to have or Deal-breaker. Ask IDA to suggest reads your own won deals, paid invoices and kinds of job (never another business's) and adds suggestions you Accept, Edit or Remove; Start from a preset fills in a ready set. The last box is the question you close the call opener with. They are saved with the search, and they label and sort your leads; nothing is left out because of them.",
        targetSelector: "[data-testid='leadgen-fit-questions'], [data-find-leads-tab], .spark-page",
        placement: "top",
      },
    ],
  },
  // Website chat stops: Ask your business, Phase 1 and Phase 2 (approved mockup 15 Nov 2026,
  // components/spark/WebsiteChatSettings.tsx). Phase 2 (16 Nov 2026): IDA Basic for websites.
  spark_lead_sources: {
    title: "Lead sources: your website chat and the places that collect inquiries",
    body:
      "Your website chat is the first card: a bubble on your website, dressed in your own name and colors, that answers with your own products and services (and, on SPARK Pro, your visitors' typed questions from your own answers and pages) and hands visitors your button. Below it, the places that already collect inquiries for you: a Google Ads lead form today, more platforms as they open up. Every chat and every lead lands in your Lead Inbox.",
    onPage: [
      // D-PHONE390-LEADSOURCES tour (29 Nov 2026): on a phone the three parts are behind one row of buttons.
      {
        title: "Three parts: Website chat, Texts & calls, Platforms",
        body:
          "This page has three parts: your Website chat, Texts & calls (your phone line), and Platforms you connect, such as a Google Ads lead form. On a phone they are three buttons at the top and you see one part at a time; on a bigger screen all three are on the page.",
        targetSelector: "[data-lead-sources-panes], .spark-page",
        placement: "bottom",
      },
      {
        title: "Look: your white label",
        body:
          "Name on the bubble (Ask with your business name, a name you choose, or just a ?), Icon (your logo, your mark or a ?), Color (from My Brand, or pick another), Greeting, Where on the screen and Pages it shows on. Powered by IDA AI is always shown at the bottom of your chat.",
        targetSelector: '[data-tour="chat-look"], .spark-page',
        placement: "right",
      },
      {
        title: "How your chat replies",
        body:
          "IDA Intake: visitors pick or type what they need, and your chat answers with a short line and your button. No AI, no usage. IDA Basic for websites answers typed questions from your own answers and your website, with a link to the right page, 1 unit of AI usage per answer; it comes with SPARK Pro and shows locked before that.",
        targetSelector: '[data-tour="chat-replies"], .spark-page',
        placement: "right",
      },
      {
        title: "Your button and wording",
        body:
          "The button your chat hands visitors: Call (your phone from your profile), Book (your booking page) or My own button with its words and link. Your wording is the line above it; a new business starts with Book your consultation here.",
        targetSelector: '[data-tour="chat-button"], .spark-page',
        placement: "right",
      },
      {
        title: "IDA Intake: what visitors can pick",
        body:
          "The products and services found on your own website, read every time you publish it, grouped the way your menu groups them. Each one is a button; its answer names your business and a See button opens its page. Rename one or untick Show to hide it; nothing has to be typed in.",
        targetSelector: '[data-tour="chat-intake"], .spark-page',
        placement: "right",
      },
      {
        title: "IDA Basic for websites",
        body:
          "Your answers come first, word for word, with no usage. Answer from my website lets IDA read your own pages and link the visitor to the right one; it never makes up a fact. Never quote a price sends every price question to your button. After your question limit (3, 5, 10 or no limit), and whenever your AI usage runs out, the chat goes back to IDA Intake by itself. It never stops.",
        targetSelector: '[data-tour="chat-basic"], [data-tour="chat-replies"], .spark-page',
        placement: "right",
      },
      {
        title: "The live preview",
        body:
          "The same code your website loads, with what is on the card right now. Pick Closed or Open, press a topic or type a question to see what a visitor gets. Save puts it on your website on the next page load.",
        targetSelector: '[data-tour="chat-preview"], .spark-page',
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: "[data-lead-sources-panes], .spark-page",
        advance: "next",
        title: "Pick a part",
        body: "On a phone, tap a button to switch parts: Website chat, Texts & calls or Platforms you connect. Leave Website chat selected for the next steps. On a bigger screen all three parts are already on the page. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="chat-look"]',
        advance: "next",
        title: "Look",
        body: "Under Name on the bubble, pick Ask with your business name, A name I choose, or Just a ?. The preview on the right follows each change.",
        placement: "right",
      },
      {
        targetSelector: 'textarea[aria-label="Greeting"]',
        advance: "input",
        waitForMs: 1500,
        title: "Greeting, type one",
        body: "Type the first thing a visitor reads, for example: Hi! What do you need? Click Next when you're done.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="chat-button"]',
        advance: "next",
        title: "Your button and wording",
        body: "Pick Call, Book or My own button. For your own button, type its words and its link (a page on your site like /contact/ works). Then check Your wording.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="chat-intake"]',
        advance: "next",
        title: "Your topics",
        body: "These come from your website. Rename any, or untick Show to hide one. No topics yet? Publish your website in Website Studio and they appear.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="chat-basic"], [data-tour="chat-replies"]',
        advance: "next",
        title: "IDA Basic for websites (SPARK Pro)",
        body: "On SPARK Pro: pick IDA Basic for websites under How your chat replies. Click + Add an answer, type a question your visitors ask and your answer, pick the page it links to and click Add. Then choose Never quote a price and after how many answers it goes back to IDA Intake. Below Pro it shows locked: click Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="chat-preview"]',
        advance: "next",
        title: "Try it in the preview",
        body: "Press a topic in the preview, then type a question. That is what a visitor sees.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="chat-save"]',
        advance: "click",
        title: "Save",
        body: "Click Save. Your website shows it on the next page load.",
        placement: "top",
      },
    ],
  },
  spark_pipelines: {
    body:
      "The steps a deal moves through from interested to paid, as columns on your Sales pipeline. Keep it to four or five steps you'd actually recognize; long pipelines get abandoned halfway through. New pipeline adds another; most businesses only need one.",
  },
  // Wave 5 (design decisions 28 Nov 2026, RR-k2, k3, k4): the line of three buttons over the board, the
  // card's next step, Move to and ... menu, the deal's window, the New deal pickers, one stage at a time
  // on a phone. Words checked against src/pages/spark/SparkDealsPage.tsx, src/lib/dealCard.ts and
  // src/components/spark/sales/DealCardActions.tsx and DealWindow.tsx, 29 Nov 2026.
  spark_deals: {
    title: "Deals: your Sales pipeline",
    body:
      "Each sale you are working on, one deal per person, with its value, close date and win chance, on the Sales pipeline board. Each card has one next step; click a card to open the deal. This is how marketing stops being a cost center and starts answering \"which of this made money\".",
    onPage: [
      {
        title: "New deal",
        body:
          "New deal asks who it is for: someone from your Lead Inbox or your contacts, each with their email or phone, town and the day they were added, so two people with one name are easy to tell apart. Then the Deal, Value, Close date, Win chance, Owner (your team, set to you) and the Starting stage.",
        targetSelector: "[data-new-deal]",
        placement: "bottom",
      },
      {
        title: "Each card has one next step",
        body:
          "The card's main button names the next step, picked from the proposal: Make a proposal, Follow up when it is sent or has gone quiet, Call when they opened it. Move to changes its column, and the ... button holds everything else in four groups: Close it, Reach out, Proposal and About this deal.",
        targetSelector: "[data-deal-actions], [data-deal-card], [data-new-deal]",
        placement: "right",
      },
      {
        title: "Click a card to open the deal",
        body:
          "The deal's window shows who it is for, the value, close date, win chance, owner and stage first. Its foot works like every record window: Lost on the left, the next step on the right, Won and Move to beside it, and the rest under More.",
        targetSelector: "[data-deal-card], [data-sales-board]",
        placement: "right",
      },
      {
        title: "Forecast, renewals and approvals",
        body:
          "The line of buttons over the board opens one panel at a time: the forecast, with its numbers on the button; the renewals and upsells due; and, when you approve proposals, the ones waiting for you. Press a button again to close its panel.",
        targetSelector: "[data-deals-panel-buttons], [data-sales-board]",
        placement: "bottom",
      },
      {
        title: "The forecast",
        body:
          "Open value, Expected this month, Expected next 90 days (each open deal's value times its win chance) and Win rate, with won and expected value by close month. Full report opens the whole forecast, which you can look at by dates, pipeline, rep, stage and lead source.",
        targetSelector: "[data-forecast], [data-sales-board]",
        placement: "bottom",
      },
      {
        title: "Each card follows its proposal",
        body:
          "Sent, Opened, Viewed again (with how many views and when) or Gone quiet: no view or reply in 5 days, or the days you set in Sales settings.",
        // D-TOUR768-CRM-STOP84 (29 Nov 2026): a card, never the whole board, and the note says why.
        targetSelector: "[data-quote-chip], [data-deal-card], [data-sales-board]",
        placement: "bottom",
        whenMissing: "No deal has a proposal out yet, so no card shows this line. It shows on a deal's card (the first card is lit) once you send a proposal from it.",
      },
      {
        title: "Quiet deals tell their owner",
        body:
          "\"Quiet N days\" means nothing has happened on the deal in that long: no note, email, move on the board or proposal view. Its owner is told once, and again only after something happens and it goes quiet again.",
        targetSelector: "[data-quiet-chip], [data-deal-card], [data-sales-board]",
        placement: "bottom",
        whenMissing: "No deal has gone quiet, so no card shows Quiet N days. It shows on a deal's card (the first card is lit) when one does.",
      },
      {
        title: "Booking link moves the deal",
        body:
          "In a card's ... menu, Reach out, Booking link sends your sales booking page (it is picked to start with). Choose the pipeline step the deal moves to when it is sent and when they book; the deal's history shows both.",
        targetSelector: "[data-booking-link], [data-deal-more], [data-sales-board]",
        placement: "left",
      },
      {
        title: "Sales settings",
        body:
          "Sales settings sets when a sent proposal, and a deal, count as gone quiet (5 and 7 days to start), and Your sales booking page: its title, length, weekly hours, intro, on or off, and the link to copy. With SPARK Business it also holds Authority settings: a manager's approval before a proposal goes out, and round robin, which gives new deals without an owner to the next rep who is not away.",
        targetSelector: "[data-open-sales-settings], [data-sales-board]",
        placement: "bottom",
      },
      {
        title: "Call and Follow up",
        body:
          "SPARK Pro, in a card's ... menu under Reach out (or the card's next step). Call opens the person's number on your phone or computer, then asks how it went; the call, the next step and your notes go on the deal. Follow up starts one of the Sales templates for this person: emails as the deal's owner that stop by themselves when they reply, book, sign or the deal closes.",
        targetSelector: "[data-deal-call], [data-deal-follow-up], [data-deal-more], [data-sales-board]",
        placement: "left",
      },
      {
        title: "Measure: Property Maps",
        body:
          "SPARK Pro, in a card's ... menu under Proposal. Measure opens Property Maps > Map a property, already set to this deal and its person; a proposal made from the card can add its lines with Use these. Without SPARK Pro it says Measure: comes with SPARK Pro.",
        targetSelector: "[data-measure-deal], [data-deal-more], [data-sales-board]",
        placement: "left",
      },
      {
        title: "Why deals are lost and won",
        body:
          "SPARK Business. Marking a deal Lost asks why, and a reason is required; Won asks why too, if you want to say. The forecast's Full report counts the reasons, the days deals spend in each step, and the deals that have stalled.",
        targetSelector: "[data-forecast-full-report], [data-forecast], [data-sales-board]",
        placement: "bottom",
      },
      {
        title: "Renewals and upsells",
        body:
          "SPARK Business with OLIVER. Renewal deals are made the days you choose (30 to start) before a yearly plan renews or ends, and a suggested upsell when a customer's history points to a service they don't have yet, with the reason on the card.",
        targetSelector: "[data-growth-panel], [data-sales-board]",
        placement: "top",
      },
      {
        title: "AI deal assistant and History",
        body:
          "SPARK Business, in a card's ... menu under About this deal. Summarize this deal gives a short summary with the next step, and Draft my next email writes your next email for you to copy and send yourself; both use your AI usage. History shows everything that happened on the deal, with each win or loss reason.",
        targetSelector: "[data-deal-summarize], [data-deal-history-open], [data-deal-more], [data-sales-board]",
        placement: "left",
      },
      {
        title: "On a phone, one stage at a time",
        body:
          "On a phone the board shows one stage: tap a stage's tab to see its deals. Each card keeps its next step, Move to and the ... menu.",
        // D-TOUR768-CRM-STOP93 (29 Nov 2026): the tabs are on a phone only; wider, a stage column, and the note says so.
        targetSelector: "[data-deals-stage-tabs], [data-stage], [data-sales-board]",
        placement: "bottom",
        whenMissing: "Stage tabs show only on a phone (a screen narrower than 768). On this screen every stage is its own column of the board; the first column is lit.",
      },
    ],
    doIt: [
      {
        targetSelector: "[data-new-deal]",
        advance: "click",
        title: "Start a deal",
        body: "Click New deal. Nothing is made until you press Make the deal.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="deal-person-search"], [data-picked-person]',
        advance: "next",
        waitForMs: 2000,
        title: "Who is this deal for?",
        body: "Type a name or email to find someone from your Lead Inbox or your contacts. The line under each name (email or phone, town, the day added) tells two people with one name apart. Click one, then press Next.",
        placement: "right",
        // D-DEALS-SG-NAMES-COVERED (29 Nov 2026): the card sat on the list of people it asks you to click.
        keepClear: "[data-person-results]",
      },
      {
        targetSelector: '[data-tour="deal-owner"], [data-create-deal]',
        advance: "next",
        title: "Owner is your team",
        body: "Owner starts as you; pick someone else from your team, or Nobody yet to let round robin choose. Then press Next.",
        placement: "top",
      },
      {
        // D-DEALS-SG-STEP4-AFTER-CANCEL (29 Nov 2026): pressing Cancel, as the words ask, left the step showing with no
        // target until Next. Cancel (or Make the deal) now moves the walk on.
        targetSelector: "[data-deal-cancel], [data-create-deal]",
        advance: "click",
        title: "The rest, then Make the deal",
        body: "Give it a Deal (its name), a Value and a Close date; Win chance is optional. Make the deal puts it on the board. For practice, press Cancel: nothing is made and the walk goes on.",
        placement: "top",
      },
      {
        targetSelector: "[data-forecast-button], [data-deals-panel-buttons]",
        advance: "click",
        title: "Open the forecast",
        body: "Click the button with your open value on it. The forecast opens under the line of buttons; press it again to close it.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-forecast], [data-deals-panel-buttons]",
        advance: "next",
        waitForMs: 2000,
        title: "The forecast",
        body: "Open value, Expected this month, Expected next 90 days and Win rate, and the chart by close month. Full report opens the whole forecast. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-deal-card], [data-sales-board]",
        advance: "click",
        title: "Open a deal",
        body: "Click a deal card (not its buttons). Its window opens. No card? Make a deal first.",
        placement: "right",
      },
      {
        // D-DEALS-SG-STEP8-RING-ONE-BUTTON (29 Nov 2026): the words name the whole foot of the window; the ring lit one button.
        targetSelector: '[role="dialog"] [data-record-footer], [data-tour="deal-window-next"], [data-tour="deal-window-title"]',
        advance: "next",
        waitForMs: 2000,
        title: "What you can do with this deal",
        body: "The foot of the window: Lost on the left, the next step on the right, Won and Move to beside it, and More for Call, Follow up, Measure, History and the rest. For practice, press nothing; close the window with the X, then press Next.",
        placement: "top",
      },
      {
        targetSelector: "[data-open-sales-settings]",
        advance: "click",
        title: "Sales settings",
        body: "Click Sales settings. Nothing changes until you press Save.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-sales-settings], [data-authority-settings], [data-open-sales-settings]",
        advance: "next",
        waitForMs: 2000,
        title: "When a deal goes quiet",
        body: "The two numbers are the days before a sent proposal, and a deal, count as gone quiet; the deal's owner is told once. With SPARK Business, approval and round robin are below. For practice, change nothing and press Next.",
        placement: "bottom",
      },
    ],
  },
  // Sales > Proposals (its catalog key is proposal tracking's).
  spark_sales_quote_tracking: {
    title: "Proposals: every proposal and where it stands",
    body:
      "One list of every proposal you made and which one needs you: Draft, Needs approval, Sent, Opened, Viewed again, Gone quiet, Accepted or Declined, with the deal it belongs to. Click a row to open it. Quotes stay in Invoicing & Administration.",
    onPage: [
      {
        title: "The tabs",
        body:
          "All, Gone quiet, Accepted and Drafts. With SPARK Business, Needs my approval lists the proposals waiting for a manager. Each tab says how many it holds.",
        targetSelector: "[data-proposal-tabs], [data-proposals-list]",
        placement: "bottom",
      },
      {
        title: "New proposal",
        body:
          "New proposal opens the same start as a deal card's Make a proposal: pick a template or Start from an empty page, then the customer. Nothing is sent until you press Send to customer.",
        targetSelector: "[data-new-proposal]",
        placement: "bottom",
      },
    ],
  },
  // Sales > Property Maps (Brandon approved the mockup 3 Nov 2026; catalog key
  // spark_sales_property_measure, SPARK Pro since 6 Nov 2026; any Pro plan before). Words checked against
  // src/pages/spark/SparkPropertyMapsPage.tsx, src/components/propertyMeasure/
  // PropertyMapEditor.tsx and MeasureWorkspace.tsx, 3 Nov 2026.
  spark_sales_property_measure: {
    title: "Property Maps: measure a property from above",
    body:
      "SPARK Pro. Every property you measured, what it is for and the proposal it is in. Map a property opens the tool: type the address, keep or draw the parking lot, drives, sidewalks, lawn, roof or fence line, and price each shape. With OLIVER each shape prices from your Products & Services; without OLIVER you get the specs: each shape's size and the labeled picture.",
    onPage: [
      {
        title: "The counts",
        body:
          "Saved property maps, how many are in a quote or proposal, and Paid property lookups this month out of your allowance. The line under them is this month's maps: how many you ran and the satellite and street map pictures they loaded. Finding the address, the outlines and the county's facts are free.",
        targetSelector: "[data-property-maps-counts], [data-new-property-map]",
        placement: "bottom",
      },
      {
        title: "Find and Not in a quote yet",
        body:
          "Find looks through the address, the customer, the deal and the proposal. Tick Not in a quote yet to see the maps that are not in a proposal: each one has Start a quote, which opens a new proposal with its lines.",
        targetSelector: "[data-property-maps-filters], [data-property-maps-list]",
        placement: "bottom",
      },
      {
        title: "Your saved maps",
        body:
          "One row per map: the Property, the Customer or deal, What was measured, where it is Used in and when it was Measured. Open brings the map back to change it or add it to a proposal. No maps yet? Map a property makes your first one.",
        targetSelector: "[data-property-map-row], [data-property-maps-list]",
        placement: "top",
      },
      {
        title: "Map a property",
        body:
          "Map a property opens the tool on its own page. A deal card's Measure opens the same page already set to that deal and its person, and the Property Maps widget in the proposal builder's Elements list opens it in a box and drops the map and its lines where you placed it.",
        targetSelector: "[data-new-property-map]",
        placement: "bottom",
      },
    ],
    doIt: [
      {
        targetSelector: "[data-new-property-map]",
        advance: "click",
        waitForMs: 3000,
        title: "Map a property",
        body: "Click Map a property. Nothing is saved until you press Save.",
        placement: "bottom",
        whenMissing: "No button: your plan does not include Property Maps yet (SPARK Pro). The page says what it comes with.",
      },
      {
        targetSelector: "[data-measure-start], [data-measure-address]",
        advance: "next",
        waitForMs: 4000,
        title: "Where to start",
        body: "Until a property is found the map says Start here, and Draw an area and Draw a line wait. Press Next.",
        placement: "top",
      },
      {
        targetSelector: "[data-measure-address]",
        advance: "input",
        title: "Step 1. The property's address",
        body: "Type the address with its city and state, for example 3800 Merle Hay Rd, Des Moines, IA. Then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-measure-find]",
        advance: "click",
        title: "Find the property",
        body: "Click Find the property. Looking it up is free and does not count against your property lookups.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-measure-place]",
        advance: "click",
        waitForMs: 6000,
        title: "Pick it",
        body: "Click the right address in the list. The map loads it from above with the shapes already known.",
        placement: "bottom",
        whenMissing: "No list yet? Check the address and press Find the property again.",
      },
      {
        targetSelector: "[data-attach-to]",
        advance: "next",
        title: "Attach to",
        body: "Pick a Contact or customer, a Deal and a Proposal if this map is for them. All optional: the map is saved either way and shows on each one you pick. Press Next.",
        placement: "left",
        whenMissing: "Attach to shows once a property is found and picked (Step 1).",
      },
      {
        targetSelector: "[data-county-facts], [data-shape-list]",
        advance: "next",
        waitForMs: 10000,
        title: "Step 3. The county's facts",
        body: "The county's own records, where the county publishes them free: Parcel, Lot size, Property class, Assessed value and more. A county that is not covered yet says so. Press Next.",
        placement: "left",
        whenMissing: "The facts show once the property has loaded.",
      },
      {
        targetSelector: "[data-shape-list]",
        advance: "next",
        title: "Keep, draw and price the shapes",
        body: "Tick the shapes in the quote and name them. With OLIVER, pick a product from your Products & Services and the price fills in; without OLIVER a rate is optional and you get the specs. Draw an area or Draw a line, above the map, adds your own. Press Next.",
        placement: "left",
        whenMissing: "The shapes show once the property has loaded.",
      },
      {
        targetSelector: "[data-map-picture]",
        advance: "next",
        title: "The picture that goes with the quote",
        body: "The satellite picture with each shape's size labeled. Keep the box ticked to put it in the proposal. Press Next.",
        placement: "top",
      },
      {
        targetSelector: "[data-map-save]",
        advance: "next",
        title: "Save, or put it in a proposal",
        body: "Save keeps the map here and on what you attached it to; press it if you want it kept. Add to a proposal… puts the lines and the picture in a proposal you pick, and Start a proposal with these lines starts a new one. Nothing is sent until you press Send to customer in the proposal. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-back-to-property-maps]",
        advance: "click",
        title: "Back to Property Maps",
        body: "Click Property Maps (top left) to go back to your list of maps.",
        placement: "bottom",
      },
    ],
  },
  spark_attribution: {
    body:
      "Which channel actually produced each deal: now a tabbed report under " + BRAND.platformShortName + " Insights > Trends > Lead Pipeline > Attribution (first-touch, last-touch, linear and U-shaped models). Expect a surprise: most businesses over-credit the last click and under-credit whatever introduced them in the first place.",
  },

  // ── Customer Success ────────────────────────────────────────────────────
  spark_nps: {
    body:
      "One question, would you recommend us, scored over time. It finds unhappy customers before they leave a public review, and happy ones before you forget to ask for one.",
  },
  spark_nps_schedules: {
    body:
      "When the survey goes out: once on a date, or every week, month or quarter. After a completed job is the highest-response moment, while the experience is still fresh.",
  },
  spark_reviews: {
    body:
      "Your public reviews across platforms, in one place to read and reply. Reviews are the single strongest local ranking factor you can directly influence.",
  },
  spark_referrals: {
    body:
      "Turns happy customers into introductions with a trackable program: this is just asking, systematically. With the new Referrals page on (16 Nov 2026), it has three tabs. Referrals: Referred this year, Became customers and Thank-yous to give, then every referral with the friend, who referred them and where it stands (Mark qualified, Decline, Mark rewarded with what you gave). Partners: the accountants, suppliers and others who send you work, each with their own link. Programs: the program's name, the form the link opens, the thank-you for your customer, the welcome for the friend, and when a referral counts. A customer's own link is in their contact window.",
    // 16 Nov 2026 (PLAN_IDA_WORK 6.4, MOCKUP_SPARK_REFERRALS_2026-11-10): the new page's stops, behind its switch.
    onPage: [
      { title: "New program", body: "Sets up a referral program: its name, the form your customers' links open, the thank-you for your customer, a welcome for the friend, and when a referral counts.", targetSelector: "[data-tour=\"referrals-new-program\"]", placement: "bottom", whenMissing: REFERRALS_NOT_ON },
      { title: "Referrals, Partners, Programs", body: "Referrals is every friend a customer or partner sent. Partners is the people who send you work. Programs is how the link and the thank-you work.", targetSelector: "[data-tour=\"referrals-tabs\"]", placement: "bottom", whenMissing: REFERRALS_NOT_ON },
      { title: "Your numbers", body: "Referred this year, how many became customers, and the thank-yous you still owe.", targetSelector: "[data-tour=\"referrals-numbers\"]", placement: "bottom", whenMissing: REFERRALS_NOT_ON },
      { title: "Each referral", body: "The friend, who referred them and where it stands. A referral counts by itself when the friend becomes a customer or pays their first invoice; Mark qualified counts it by hand. Mark rewarded asks what you gave, and shows it on the referral.", targetSelector: "[data-tour=\"referrals-list\"]", placement: "top", whenMissing: REFERRALS_NOT_ON },
    ],
    doIt: [
      { targetSelector: "[data-referrals-tab=\"programs\"]", advance: "click", waitForMs: 8000, title: "Open Programs", body: "Click Programs.", placement: "bottom", whenMissing: REFERRALS_NOT_ON },
      { targetSelector: "[data-tour=\"referrals-program\"]", advance: "next", waitForMs: 8000, title: "Your program", body: "Pick the form the link opens and write the thank-you for your customer, then Save. Until a form is picked, nobody has a link to share.", placement: "top", whenMissing: "No program yet: New program at the top makes one." },
      { targetSelector: "[data-referrals-tab=\"partners\"]", advance: "click", waitForMs: 8000, title: "Open Partners", body: "Click Partners.", placement: "bottom", whenMissing: REFERRALS_NOT_ON },
      { targetSelector: "[data-tour=\"referrals-add-partner\"]", advance: "next", waitForMs: 8000, title: "Add partner", body: "Add an accountant, supplier or anyone else who sends you work. Copy link gives them their own link.", placement: "left", whenMissing: REFERRALS_NOT_ON },
      { targetSelector: "[data-referrals-tab=\"referrals\"]", advance: "click", waitForMs: 8000, title: "Back to Referrals", body: "Click Referrals: every friend sent your way shows here, with Mark qualified, Decline and Mark rewarded.", placement: "bottom", whenMissing: REFERRALS_NOT_ON },
    ],
  },

  // ── AI Tools (gone 23 Oct 2026: AI Writer is in the composers; these are merged rows) ──
  spark_intelligence: {
    body:
      "Scores every contact on engagement, recency, value and quality. Use it to prioritize who gets a personal call rather than another email: it's a sorting tool, not a verdict.",
  },
  spark_activity_stream: {
    body:
      "A live feed of everything happening: opens, clicks, form fills, lifecycle status changes. Good for a sanity check that data is flowing; not somewhere to spend your day.",
  },

  // ── Insights (the last group of the menu: Overview, Trends, Intelligence; Insights BI v2, 11 Nov 2026) ────────────────
  spark_ia_insights_health: {
    title: "Insights Overview: what matters right now",
    body:
      "Insights is the last group of the SPARK menu: Overview, Trends and Intelligence, also the tabs at the top of the page. The Overview fits on one screen: the date range and what to compare it with, your key numbers, the Doing well and Focus section, and six charts.",
    more:
      "Each key number has a small 12-month line and its change. Doing well and Focus holds three to five of each and is the most important part of the page. The six charts are Leads coming in, Score by area, Biggest changes, New leads by source, Lead to customer and Emails sent by type. When the Growth scorecard is on for your business, it sits after your key numbers: last month's new customers by channel, what they paid, the ad spend we can see and the cost per new customer, with IDA's one recommendation. Every item in Doing well and Focus opens What this means: what the number is, what the change means and, for a Focus item, what to do (Try a small change, Revisit your strategy). Every chart has What is this? and a one-line note on whether you are doing well or badly. Click a bar in Score by area to filter the page; the arrow opens that area.",
    onPage: [
      { title: "The tabs", body: "Overview, Trends and Intelligence: the same three as the menu. All reports opens every report as a full table.", targetSelector: "[data-tour=\"insights-tabs\"]", placement: "bottom" },
      { title: "Date range and compare", body: "Pick 1, 3, 6 or 12 months, and compare with the previous period or the same period last year. Every number, chart and Doing well or Focus item on the page uses this one comparison. A compare your history cannot hold yet is grayed out.", targetSelector: "[data-tour=\"insights-slicers\"]", placement: "bottom" },
      { title: "Your key numbers", body: "The SPARK score first, then the numbers that matter most, each with its last 12 months and its change. Click one for its 12-month trend: this period against the one you compare with, in plain words.", targetSelector: "[data-tour=\"insights-kpis\"]", placement: "bottom" },
      // 16 Nov 2026 (PLAN_IDA_WORK 6.2, MOCKUP_GROWTH_SCORECARD_2026-11-10): the Growth scorecard after the key numbers, behind its switch.
      { title: "Growth scorecard", body: "Last month's new customers by where their first inquiry came from: what they paid, the ad spend we can see and what each new customer cost, against your plan where you have one. Not tracked, Not worked out and No plan yet mean nothing is guessed. IDA recommends under it names where to move budget when one channel costs much more per customer.", targetSelector: "[data-tour=\"insights-growth-scorecard\"]", placement: "bottom", whenMissing: "The Growth scorecard shows here once it is turned on for your business." },
      { title: "Doing well and Focus", body: "Three to five of each: what is moving the right way, and what needs you, the biggest items marked Major. Click an item, or What this means, for a plain explanation; What to do gives a small change to try and a bigger rethink.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
      { title: "The charts", body: "Six charts of your real numbers. The question mark on each says what it shows, and the line under it says how you are doing. Hover for exact numbers; Details or Full table goes deeper.", targetSelector: "[data-tour=\"insights-visuals\"]", placement: "left" },
    ],
    // Self Guided for "Insights basics" and "Reading your Insights" (Help; Insights BI v2, 11 Nov 2026): look and open only.
    doIt: [
      {
        targetSelector: "[data-tour=\"insights-slicers\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Date range and compare",
        body: "Every number on the page follows these: the months you look at, and what they are compared with.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-tour=\"insights-kpis\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Your key numbers",
        body: "Your SPARK score, then the numbers that matter most. Green arrows are moving the right way; red, the wrong way. Click one for its trend over the year.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-tour=\"insights-growth-scorecard\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Growth scorecard",
        body: "Read last month's new customers by channel, then the cost per new customer where the ad spend is known. Ahead of plan and under the planned cost are green; behind and over are red.",
        placement: "bottom",
        whenMissing: "The Growth scorecard shows here once it is turned on for your business.",
      },
      {
        targetSelector: "[data-tour=\"insights-ida-says\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Doing well and Focus",
        body: "The most important part of the page: three to five things going well (green), and three to five to focus on (amber, the biggest marked Major in a darker amber), biggest first.",
        placement: "right",
      },
      {
        targetSelector: "[data-tour=\"insights-what-to-do\"]",
        advance: "click",
        waitForMs: 8000,
        title: "What to do about it",
        body: "Click What to do on a Focus item, Open Rate down 1.2 points for example.",
        placement: "right",
      },
      {
        targetSelector: "[data-tour=\"insights-actions\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Two ways to act",
        body: "Try a small change: one thing to do this week. Revisit your strategy: the bigger rethink if the small change is not enough. Above them, what the number is and what the change means. Close it with the X when you are done.",
        placement: "top",
      },
    ],
  },
  spark_ia_insights_trends: {
    title: "Trends: how each area is moving",
    body:
      "Trends fits on one screen: your Trends score and each area's main number, the Doing well and Focus section for every Trends area, and a small chart for each area (Contact Health, Lead Pipeline, Campaign Performance, Deliverability, and Automation & Retention) with its score and its last 12 months. Click an area's chart to open it. An area opens on one screen too: its numbers (click one for its 12-month trend, then Show it on the main chart), its own Doing well and Focus (See the trend opens the number behind each), and six charts, then its reports by section. Click a bar or a slice to filter the page to that item; Full table opens a report, Leads by Source for example, where you can search, sort, filter and export every row.",
    onPage: [
      { title: "Each area", body: "One small chart per area: its score, its main number over 12 months, and how many things are going well or need you. Click one to open the area.", targetSelector: "[data-tour=\"insights-first-visual\"]", placement: "bottom" },
      { title: "Doing well and Focus", body: "Across every Trends area, the biggest moves either way. Each opens What this means.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
      { title: "Every report", body: "All reports opens every report as a full table: search, sort, filter and export, with the area's other reports on the left.", targetSelector: "[data-tour=\"insights-all-reports\"]", placement: "left" },
    ],
  },
  spark_ia_insights_intelligence: {
    title: "Intelligence: where things are heading",
    body:
      "The modeled view, in the same one-screen shape as Trends: the Intelligence score, the Doing well and Focus section from what the models read, and a small chart per area (Churn Prediction, Campaign ROI, Pipeline & Customer Value, and List Growth Forecast) with its history and the next three months projected, the likely range shaded. An area shows its forecast, the months that were unusual and its reports as full tables. A projection is a reading of your last 12 months, not a promise.",
    onPage: [
      { title: "Each area", body: "Its score, its main number and the next three months projected. Click one to open the area. The cards above it say what each number is: in 3 months is the projection, this month is the latest month.", targetSelector: "[data-tour=\"insights-first-visual\"]", placement: "bottom" },
      { title: "What the models read", body: "What is heading the right way, and what is heading the wrong way, with what to do about it.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
    ],
  },
  // IDA as your manager (16 Nov 2026, MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16, built as drawn). IDA Ultra since 17 Nov 2026; names from src/lib/managerNames.ts; behind VITE_IDA_MANAGERS.
  spark_ia_insights_growth_plan: {
    title: `${MANAGER_NAMES.spark.plan}: is the strategy working, and what comes next?`,
    body:
      `Your ${MANAGER_NAMES.spark.plan} in one place, by quarter. Four buttons across the top: Report, Strategy, Adjustments and Needs you; Report opens first and is the same run as your Strategic Business Plan. Year and Quarter show last quarter, this quarter or next quarter.`,
    more:
      `Strategy shows the goal math (each number says Your data, You said or Playbook), the channel mix and budget, and the 90-day calendar with each line's job; a draft (titled by its quarter: Next quarter's plan, or This quarter's plan for a first plan) has Approve the plan, Change something and Not now, which leaves the draft waiting, then Call scripts and Closing. Report holds the run's findings, then the Growth scorecard against the plan by now. Talk it through with IDA opens the plan chat: IDA asks what a marketing manager would ask, one question at a time (your goal, best customers, what sells, seasons, budget and time, what has worked, how much more work you can take on), and writes the strategy from your answers. Without IDA Ultra (a Business plan, or the IDA Ultra upgrade), IDA does the jobs you switch on and this page says it comes with IDA Ultra.`,
    onPage: [
      { title: "Four buttons", body: "Report opens first: the run's findings and how the quarter is going. Strategy is the strategy for the quarter; Adjustments is each change proposed, here or from your Strategic Business Plan, with Approve, Change something or Decline; Needs you is this week's card.", targetSelector: "[data-tour=\"manager-plan-tabs\"]", placement: "bottom", whenMissing: "This page shows once IDA as your manager is switched on for your business." },
      { title: "The Report", body: "Each finding has one verdict, On track, Keep an eye on or Needs attention, the same one your Strategic Business Plan shows, with IDA's note under it when looking downstream changed it. A number going up or down is a fact; the verdict says whether it is good for the business. Report opens on a summary: the headline numbers, then On track and Needs attention, or keep an eye on, the top five each by money at stake. A row opens the full report at that finding; Open the full report holds every finding, the Growth scorecard, each line against its target, the monthly reviews and what IDA could not read. Back to the summary returns. The line at the top says Same run as your Strategic Business Plan with the day, Open the plan and Run again.", targetSelector: '[data-tour="manager-report"], [data-tour="manager-report-full"]', placement: "top", whenMissing: "The Report shows once the page is switched on." },
      { title: "Open the full report", body: "Everything else is one press away: every finding as a full card with IDA's note, and this strategy's own results. The line beside the button says what is inside. Back to the summary, top left, returns; so does your browser's Back.", targetSelector: '[data-tour="manager-report-open-full"], [data-tour="manager-report-full"]', placement: "top", whenMissing: "The button shows under the two columns once the page is switched on. Press Next." },
      { title: "Year and Quarter", body: "Pick last quarter, this quarter or next quarter. Quarters after next are not offered yet.", targetSelector: "[data-tour=\"manager-plan-slicers\"]", placement: "bottom", whenMissing: "The Year and Quarter show once the page is switched on." },
      { title: "This week", body: "On Needs you: what happened against the plan, this week's lines with what each needs from you, and Approve the week. Needs you is always this week.", targetSelector: "[data-tour=\"manager-needs-you-week\"]", placement: "top", whenMissing: "Open Needs you to see this week's card." },
    ],
    doIt: [
      { targetSelector: '[data-plan-tab="strategy"]', advance: "click", title: "Open Strategy", body: "Click Strategy: the strategy for the quarter. Nothing changes when you look.", placement: "bottom" },
      { targetSelector: '[data-plan-tab="report"]', advance: "click", title: "Back to the Report", body: "Click Report: the run's findings, each with its one verdict, then how the quarter is going against the strategy.", placement: "bottom" },
      { targetSelector: '[data-plan-tab="needs-you"]', advance: "click", title: "Open Needs you", body: "Click Needs you: this week's card. Approve the week, or each line's Approve, Change something or Skip, is your own step; this walk does not press them.", placement: "bottom" },
    ],
  },
  spark_ia_insights_reports: {
    title: "Every SPARK report, as a full table",
    body:
      "Every SPARK report from every area, listed on the left by area and section with a search. Category chips above the list (all of them on by default, with how many reports each holds) narrow it: pick one or more and the list shows the reports in any of them, and your pick is remembered. The open report is a full table: search it, filter it, click a column to sort, export it as a CSV, and click a row for its detail. Full analysis shows the report's longer reading. Only one area opens the same report with just that area's list.",
  },

  // ── Sending setup ────────────────────────────────────────────────────────
  // Added 2026-09-01. These are the technical settings a client hits early and
  // has no way to reason about — Brandon walked Sender Setup cold and could not
  // tell what it was for, which is the same wall a customer hits.
  spark_sender_domains: {
    title: "Sender Setup: deciding what address your emails come from",
    body:
      "Every email you send has to come from somewhere, and the receiving inbox has to believe it. This page gives you two ways to get there. Option one hands your business its own address on our email domain: nothing to set up, working in about a minute. Option two sends from your own domain, which is what your customers should see, and needs four records added to that domain once. Both are step-by-step; you can't get lost in either.",
    onPage: [
      {
        title: "Two options, and the honest difference",
        body:
          "The " + BRAND.platformName + " option gives you an address like yourbusiness@" + BRAND.senderDomain + ". It works instantly because we already own and have proved that domain: there is genuinely nothing for you to do. Your own business email looks better to customers and is the one we recommend, but a domain is not something we can change on your behalf, so somebody has to add four records to it once. Start on option one if you want to send today; move to option two when you have ten minutes and access to your domain.",
      },
      {
        title: "Sending and receiving are different jobs",
        body:
          "The address on the front of your email does not have to be a real mailbox: plenty of businesses send from an address nobody logs into. What must be real is the reply address. If someone hits Reply and that address has no mail server behind it, their message disappears and nobody finds out. The walkthrough checks that for you before you finish, which is step four.",
      },
      {
        title: "The four records, without the jargon",
        body:
          "The first proves the domain is really yours: it is the one most often missed, and nothing works without it. The second is a public list of who is allowed to send using your address; ours has to be on it. The last two are signing keys, so an inbox can tell the message wasn't altered on the way. A fifth, optional one tells inboxes what to do with fakes; leave it until everything else is green.",
      },
      {
        title: "Only ever ONE 'who may send as you' record",
        body:
          "A domain is allowed exactly one of these. If there is already one, for Google Workspace, or your website host, add our part to the existing record and keep everything that is in it. Replacing it is how a business accidentally stops its own email, and it is the single most common way this goes wrong.",
      },
      {
        title: "Waiting is not failing",
        body:
          "Records take minutes to spread around the world, sometimes longer. Straight after you add them the check will say 'not yet': that is expected. Come back and press Check again rather than assuming something broke. If a record is still missing an hour later, it is almost always because the Name and the Value got swapped.",
      },
    ],
    doIt: [
      {
        targetSelector: 'button[data-tour="sender-add"]',
        advance: "click",
        title: "Let's set your sending address up",
        body:
          "This is a once-only job and you end up able to send email as your business. Click Add sender.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="sender-own-email"]',
        advance: "click",
        waitForMs: 2000,
        title: "Pick the recommended option",
        body:
          "Two cards. The left one gives you an address on our domain in a minute: a perfectly good place to start, and you can come back to it any time. We're going to walk the right one, 'Send from my own business email', because that is what your customers should see. Click it.",
        placement: "bottom",
      },
      {
        targetSelector: 'input[data-tour="sender-email"]',
        advance: "input",
        waitForMs: 2000,
        title: "Step 1: the address emails come FROM",
        body:
          "A full address on a domain you control, like hello@yourbusiness.com. Not a Gmail or Outlook address: those providers will not let anyone send as them. It does not need to be a mailbox you can log into; it is what appears in the recipient's inbox. We take the domain from the part after the @.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="sender-continue"], .spark-page',
        advance: "next",
        title: "Step 2: where replies land",
        body:
          "Leave the box ticked and replies come back to the same address. Untick it if you would rather replies went somewhere else: the inbox you actually check every day is usually the right answer. This is the one people get wrong, and they find out when a lead goes missing.",
        placement: "top",
      },
      {
        targetSelector: 'input[data-tour="sender-display-name"], .spark-page',
        advance: "next",
        title: "Step 3: the name people see",
        body:
          "In an inbox the name shows first and the address second. Use the name customers know you by, and keep it short: inboxes cut long names off. The preview underneath shows exactly how it will look.",
        placement: "right",
      },
      {
        targetSelector: '.spark-page',
        advance: "next",
        title: "Step 4: can that address actually receive?",
        body:
          "We look up the reply domain and tell you plainly whether mail can be delivered there. Green means replies will arrive. Red means that domain has no mail server, so anything sent to it vanishes: go back and use a different reply address. Amber means the lookup itself failed and is worth retrying.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="sender-verify"], .spark-page',
        advance: "next",
        waitForMs: 4000,
        title: "Step 5: the four records",
        body:
          "If we look after DNS for this domain there is a button and we add them for you. If not, you get all four with Copy buttons, plus 'Email these to my web admin', which is exactly what to press if somebody else built your website. Each card says in plain English what that record is for; the Name and Value are what gets typed in.",
        placement: "top",
      },
      {
        targetSelector: '.spark-page',
        advance: "next",
        title: "Step 6: check, and be patient once",
        body:
          "Press Check and each record turns green as it goes live. 'Not yet' straight after publishing is normal, not a failure: wait a few minutes and check again. Continue only lights up once the required records have all passed.",
        placement: "top",
      },
      {
        targetSelector: '.spark-page',
        advance: "next",
        title: "Step 7: switching sending on",
        body:
          "The last step connects your domain to the service that issues the send and registers your address on it. Verified has never meant ready: this is the part that makes it true. If it says the final step is pending an " + BRAND.platformName + " administrator, that is ours to finish, not yours: your records are right, and your emails keep going out from the " + BRAND.platformName + " address until it is done.",
        placement: "top",
      },
    ],
  },
  spark_senders: {
    title: "Senders: the name and address on your email",
    body:
      "The domain earns the right to send; a sender is what the recipient sees in their inbox: your business name and an address like hello@ your domain. Add one per address you want to send from, mark the one you use most as default, and set a reply-to if replies should land somewhere else, like an inbox you actually read. Cold emails to new leads go out from their own sending domain, set up on the Sending domain for Cold Emails card on this page.",
    onPage: [
      {
        title: "Add sender does the whole job",
        body:
          "Add sender asks what address you want, sorts the domain out behind the scenes, and adds the records for you when we look after the domain. Your sending addresses and the Domains they send from are listed on the left.",
        targetSelector: '[data-tour="sender-add"]',
        placement: "bottom",
      },
      {
        title: "Reply-to is the one people forget",
        body:
          "You can send as an address that has no mailbox behind it. What you must not do is leave customers replying into a void: set reply-to to an address a person reads. Add sender asks where replies should go, and an address that has one says Replies go to under it. This is exactly how quote replies get lost.",
        targetSelector: '[data-tour="sender-list"]',
        placement: "right",
      },
      {
        title: "Sending domain for Cold Emails",
        body:
          "Cold emails to new leads go out from a separate domain and its own mailboxes, never from your everyday address, so your main address keeps its good name. Replies come to your inbox. The card shows your plan and how many sending mailboxes it comes with. It appears once your business has a Leads package.",
        targetSelector: '[data-tour="sending-domain-card"]',
        placement: "bottom",
      },
      {
        title: "The domain we'll set up, and your mailboxes",
        body:
          "Before one is set up, the card finds a sending domain close to your business's name and shows it under We'll set up. Under it are your sending mailboxes, suggested from your name; change any of them before you go on.",
        targetSelector: '[data-tour="sending-domain-mailboxes"], [data-tour="sending-domain-card"]',
        placement: "bottom",
      },
      {
        title: "OK, set up: this one buys the domain",
        body:
          "OK, set up (with the domain's name) buys that domain for your business and makes its mailboxes. Real money moves when you press it, so press it only when you mean to. Pick your own sending domain lets you search for a name you like instead; each result's Use this one button shows its monthly price and also buys.",
        targetSelector: '[data-tour="sending-domain-ok"], [data-tour="sending-domain-card"]',
        placement: "top",
      },
      {
        title: "After it is set up: the warm-up",
        body:
          "While it is being set up the card shows five steps, each marked done, being worked on, waiting or a problem, and says who a waiting step waits on: our team, or you. Check again now checks it right away and never buys anything; a step that takes too long shows the support ticket we opened for you. When it reads Ready to send it shows Sends left today across your mailboxes and each mailbox's day. A new mailbox warms up: it sends 20 cold emails on its first day, then 5 more each day, up to 50 a day. A line like Day 2 of warming up: 3 of 25 sent today is that ramp. A paused mailbox says Paused, why (for example, too many bounces) and what you can do. Your Lead Journey's sends spread across the mailboxes.",
        targetSelector: '[data-tour="sending-domain-ready"], [data-tour="sending-domain-card"]',
        placement: "bottom",
      },
      {
        title: "Set up your Lead Journey",
        body:
          "Under the card is Set up your Lead Journey. When the page opens we make your three journey emails (Email 1, then 2A or 2B), as drafts, and the journey for you, switched off; if you see Set up my Lead Journey, press it. You can review them before your sending domain is ready. Four steps: 1 Review your emails (Publish, Edit or Save & decide later on each), 2 Your Lead Journey in plain words (Publish turns it on), 3 Your Call list, 4 Your first leads run (Run it now or Not now). Walk me through Lead Gen setup, at the top right of that section, walks you through all of it, from your cold email sender to your first lead run.",
        targetSelector: '[data-tour="lead-journey-walkthrough"], [data-tour="sending-domain-card"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="sending-domain-card"]',
        advance: "next",
        waitForMs: 6000,
        title: "Find the Cold Emails card",
        body: "This is Sending domain for Cold Emails. We'll look at it together and stop before anything is bought. (No card? It appears once your business has a Leads package.)",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="sending-domain-mailboxes"], [data-tour="sending-domain-ready"], [data-tour="sending-domain-card"]',
        advance: "next",
        waitForMs: 4000,
        title: "Your sending mailboxes",
        body: "Not set up yet: these are the mailbox names we suggest, before the @. Click one and type to change it; nothing is saved until you press OK. Already set up: each mailbox shows how many it has sent today, and its warm-up day.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="sending-domain-ok"], [data-tour="sending-domain-card"]',
        advance: "next",
        title: "Stop here: OK, set up buys the domain",
        body: "Do not press OK, set up during practice. It buys the domain and makes the mailboxes, and that costs money. Press it later, when you are ready to send cold emails.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="sending-domain-pick"], [data-tour="sending-domain-card"]',
        advance: "next",
        title: "Or pick your own name",
        body: "Pick your own sending domain opens a search: type a name and press Search to see .com and .net names that are free. Searching is safe; Use this one buys the name and adds a monthly charge.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="sending-domain-card"]',
        advance: "next",
        title: "What happens after",
        body: "While it is set up, the card shows five steps and who each one waits on; Check again now is safe to press, it never buys anything. Once it reads Ready to send, it shows Sends left today and each mailbox's warm-up: 20 on the first day, 5 more each day, up to 50 a day.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-journey-walkthrough"], [data-tour="sending-domain-card"]',
        advance: "next",
        waitForMs: 4000,
        title: "Then: Set up your Lead Journey",
        body: "Right under the card. We make your three emails, as drafts, and the journey, switched off, when the page opens (if you see Set up my Lead Journey, press it), and the four steps show here, even before your sending domain is ready. Read each email, then Publish, Edit or Save & decide later; Publish on step 2 is what turns the journey on, once your sending domain is ready. For the whole setup step by step, press Walk me through Lead Gen setup at the top right of that section.",
        placement: "top",
      },
    ],
  },
  spark_signatures: {
    body:
      "The block that goes at the bottom of your emails: name, role, phone, links. Set it once here and every send picks it up, instead of it being retyped (and drifting) in each template.",
  },
  spark_custom_fields: {
    title: "Custom Fields: the things we didn't think of",
    body:
      "Every business tracks something the standard contact record doesn't have: policy renewal date, gate code, dog's name. Define it once here and tick where it shows: the customer card, or Merge field to use it as a tag in emails and documents.",
  },
  spark_customer_lifecycle: {
    title: "Customer lifecycle: Lead, Prospect, Customer",
    body:
      "Pick the lifecycle statuses your people move through: Basic (Lead, Prospect, Customer, Past customer, Re-engaged customer), Moderate (adds Qualified prospect and Proposal sent) or Advanced (every one). Under each lifecycle status you see what puts someone there by itself, and you can switch any of those rules off. Saving applies from now on; nobody already placed is moved.",
    onPage: [
      {
        title: "Basic, Moderate or Advanced",
        body: "Start with Basic. Add more only when you actually treat those people differently.",
        targetSelector: "[data-lifecycle-presets]",
        placement: "bottom",
      },
      {
        title: "The rules that move people for you",
        body:
          "A website form or a confirmed booking makes someone a Prospect, and an accepted quote or a started job makes them a Customer. Switch off any rule you'd rather do by hand; to change one person, open them and use Lifecycle.",
        targetSelector: "[data-lifecycle-rules]",
        placement: "top",
      },
      {
        // 22 Nov 2026 (Brandon: "Schedule job should probably move them but that's the customer lifecycle they can choose from").
        title: "When a job is scheduled",
        body: "Booking a time for a job moves the job to Scheduled and the customer to the status you pick here: Customer unless you change it, or Don't change their lifecycle status. Nobody is moved backwards.",
        targetSelector: "[data-lifecycle-job-scheduled]",
        placement: "top",
        whenMissing: "When a job is scheduled shows here when the business has OLIVER.",
      },
    ],
  },
  spark_quiet_hours: {
    title: "Quiet Hours: don't text people at 3am",
    body:
      "One window for your whole business when outgoing texts are held back. Texts land on a phone on a bedside table, and a 3am message is how you lose a customer and earn a complaint. Set the start and end hour and your time zone once, then choose what happens to a text inside the window: Queued holds it until the window ends and then sends it; Rejected does not send it at all.",
  },
  spark_tracking: {
    title: "Tracking Pixels: knowing which visits became customers",
    body:
      "A one-line snippet for your website. With it, an anonymous visitor who later fills in a form can be joined up to everything they read beforehand, which is what makes attribution reporting meaningful instead of guesswork. Without it, you only ever see what people did AFTER they were already in your CRM.",
  },
  spark_calendar_sync: {
    body:
      "Connects your real calendar so bookings and availability stay in step. Once linked, a meeting booked here shows up in the calendar you actually live in, and a busy block there stops it being double-booked here.",
  },
  spark_service_category: {
    body:
      "Pick the industry your business is in. It decides which industry benchmarks your Insights compare you with.",
  },
  spark_api_keys: {
    title: "API Keys: letting other software talk to yours",
    body:
      "A key is a password for a program rather than a person. Create one when another system needs to read or write your data, and give it only to that system. Treat it exactly like a password. It is shown once, it is not recoverable, and anything holding it can act as you.",
    onPage: [
      {
        title: "If a key leaks, revoke it",
        body:
          "Revoking is instant and safe: the key stops working, and you issue a new one to whatever legitimately needed it. Never leave a suspect key alive because rotating it feels like a hassle.",
      },
    ],
  },
  spark_secrets: {
    title: "Business Secrets: credentials for your connected accounts",
    body:
      "Where the credentials for third-party services you've connected are held. You rarely need this page directly; connections are normally made from the integration itself. Come here to see what is stored and to remove something you've stopped using.",
  },
  spark_config_backup: {
    title: "Configuration Backup: a copy of how you've set things up",
    body:
      "Exports your SPARK configuration, dashboards, reports, custom fields, rules and templates, as a file you can re-import. It is a snapshot of your SETUP, not of your contacts or your sends. Worth taking before a big reorganization, so 'undo' is a real option.",
  },
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  // spark_webhooks: moved with its page to ARGUS > Connections > Webhooks (12 Nov 2026);
  // its tour is in content/argusPages.ts.
  // AI Writer: no page since 23 Oct 2026; "Write with AI" is in the campaign
  // composer and Email Studio (the Campaigns tour's "Write with AI" step).
};
