import type { HelpTopic } from "./types";

// Brandon's approved mockup is the shape. Words checked against
// src/pages/spark/SparkCampaignsPage.tsx (Email / SMS, Templates, + New
// campaign, the columns, Draft / Ready / Archived), src/components/spark/SparkCampaignComposerModal.tsx
// (Email Basic / Email Studio / SMS, Campaign name, Recipients (list), Subject,
// From, Save draft, Schedule, Send now), src/components/spark/SparkCampaignWindow.tsx
// and src/lib/campaignWindow.ts (Totals, Sends, What went out, Revisions, the
// status buttons), 31 Oct 2026. 16 Nov 2026: Send now's send-limit refusal (Schedule for
// tomorrow, Pick a smaller list) and the paused note (MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10).
export const TOPIC: HelpTopic = {
  id: "email-campaign",
  group: "spark",
  title: "Create and send an email campaign",
  short: "Email campaigns",
  answer:
    "Email campaigns are your general outreach tool. They live in {path}. That page lists all your campaigns and is where you create a new one.",
  learn: "To learn how to set one up:",
  path: ["CRM & Marketing", "Outreach", "Campaigns"],
  open: { label: "Open Campaigns", route: "/app/services/spark_campaigns" },
  tour: ["spark.spark_campaigns"],
  selfGuided: ["spark.spark_campaigns"],
  asks: [
    "how do I create an email campaign",
    "how do I send my first email campaign",
    "how do I build an email campaign",
    "how do I schedule a campaign",
    "how do I send a test email",
    "how do I send an email to my customers",
    "how do I email a list",
    "where are my campaigns",
    "how do I see who opened my campaign",
    "how do I change the address my emails come from",
    "how do I change where replies go",
    "how do I make an email signature",
    "how do I add a signature to my emails",
  ],
  minutes: 5,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What a campaign is",
      text: [
        "One email to a list of people, sent now or at a time you pick. Email Basic is a quick text email; Email Studio designs a branded one. (SMS sends a short text instead.)",
        "Each campaign is Draft (still being written), Ready (finished, or already sent) or Archived (put away).",
      ],
    },
    {
      heading: "Steps",
      asks: ["send an email blast to my customers", "send a mass email", "how do I send a campaign"],
      steps: [
        "Open CRM & Marketing → Outreach → Campaigns, then click + New campaign.",
        "Pick Email Basic or Email Studio. (You can't switch between email and text later.)",
        "Type the Campaign name. Only you see it.",
        "Under Recipients (list), pick who gets it. You can leave it blank for now and pick before sending.",
        "Type the Subject. Write with AI can suggest one; type {{ to add a merge word like their first name.",
        "Pick the From sender. No sender yet? Set one up under Settings (the gear) → SPARK → Senders.",
        "Write the message under Body. For Email Studio, click Open Email Studio: it opens on the start screen every studio has (pick a ready-made email or one of your templates, or start blank). Design it in the Design Studio: Send me a test mails it to you exactly as a real send would, Save draft keeps it in the campaign, and Use this email brings it back to the campaign.",
        "Click Save draft to keep it without sending.",
        "When it is ready, click Schedule, pick the day and time, and click Confirm schedule; or click Send now. An email cannot be taken back once it goes.",
        "If the send is bigger than what can still go out today, nothing is sent and the campaign says so: click Schedule for tomorrow, or Pick a smaller list. If your marketing email is paused, Send now is off and says Sending is paused for this business (see Email sending limits and a paused sender).",
      ],
    },
    {
      heading: "A/B test the subject line",
      asks: ["how do I A/B test a subject line", "does an A/B test pick the winner by itself", "my list is too small for an A/B test"],
      text: [
        "An A/B test sends two subject lines to slices of your list and lets the better one go to everyone else. The body, the sender and the list are the same for both.",
        "Tests that finish by themselves: after the wait you set (4 hours unless you change it), the test picks the winner and sends it to the people who were held back, then tells you how it went. Clicks pick the winner unless you choose opens, because Apple Mail can overstate opens. If the two are too close to call, your first email (A) is sent to everyone else and the note says so.",
      ],
      steps: [
        "In the composer, switch on A/B test the subject line and type Subject B.",
        "Under Test group, pick how much of the list takes part: 20% (10% get A, 10% get B), 50%, or 100% where no one waits. Everyone else waits for the winner.",
        "Under Winner is the email with more, pick Clicks (the default) or Opens.",
        "Leave the box ticked to have the test finish by itself, and change the hours if you like. Untick it and the rest of the list waits until you press Declare on the A/B Tests page.",
        "If your list is small, a card says so in your own numbers (for example: with 420 people, each email in the test reaches about 42). Press Send one email to everyone, or Test anyway. A small list never blocks a test.",
        "Save, then Send now or Schedule. When the wait is over you get a note, and the A/B Tests page shows the result: for example B won on clicks with both rates and how many people got it, or Too close to call.",
        "If the winner could not be sent (for example your marketing email is paused), the A/B Tests page says why and offers Try sending to the rest again.",
      ],
    },
    {
      heading: "After it goes",
      text: [
        "The list shows Sent to, Open rate, Click rate and Last sent. A campaign that went out reads Ready, never Draft.",
        "Open the campaign to see its window: Totals adds up every send (sent, delivered, bounced, opened, clicked, replied, unsubscribed); Sends lists each send, newest first, and opening one shows its people; What went out keeps the exact copy each send used; Revisions lists every save.",
        "The window's header has Edit (back to the composer) and the status buttons: Mark ready, Back to draft, Archive, and Restore on an archived one. Used by names any journey that sends the campaign.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: emails and campaigns",
      steps: [
        "Open CRM & Marketing → Outreach → Campaigns and open the campaign. Totals shows sent, delivered and bounced: a bounce is an address that does not take mail.",
        "Nothing went out: check the campaign was sent (Send now) or scheduled (Schedule, then Confirm schedule), and that Recipients has a list with people in it.",
        "Emails land in spam or the sender is refused: check your sender under Settings (the gear) → SPARK → Senders, and your own domain under Account menu (top right) → Business settings → Email Sender Domain. Use Send me a test to see the email as a real send.",
        "People who unsubscribed are never sent to again: that is the law, and it can't be switched off.",
        "Your sender domain will not verify: open Account menu (top right) → Business settings → Email Sender Domain, click the domain and click Verify. A record with a red X was not found: check it was added where your domain is managed with the Host and the Value in the right boxes, and that the domain has only one SPF record. DNS changes can take up to 24 hours, so try Verify again later. Until it is Verified, email goes out from the platform's own address.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    {
      heading: "Steps: set the address your email comes from and where replies go",
      asks: ["what address do my emails come from", "how do I send from my own domain", "where do replies to my campaigns go"],
      steps: [
        "Open Settings (the gear) → SPARK → Senders and click Add sender.",
        "Under Send emails from, type an address on a domain you control, usually your website's domain (your own name at your own domain). Do not use a Gmail or Outlook address: those providers will not let IDA send as them.",
        "Replies go to the same address unless you clear the box that says so. To send replies somewhere else, type a real mailbox you check every day under Send replies to.",
        "Follow the steps on the page to verify your domain. Until it is verified, email goes from the shared address and may land in spam more often.",
        "The same page has the Create this address button for a new address and a preview of what lands in a recipient's inbox.",
      ],
    },
    {
      heading: "Steps: make an email signature",
      asks: ["how do I add my name and phone to the bottom of emails", "where do I set my email sign off", "how do I pick a default signature"],
      steps: [
        "Open Settings (the gear) → SPARK → Signatures and click Add signature.",
        "Type a Name for it (for example Friendly closer) and the Body, your closing text. The Live preview shows it the way recipients will see it.",
        "Save. Mark one as the Default to have it picked automatically. Any signature can be chosen from the Signature dropdown when you write a campaign.",
        "To change or remove one, use Edit or Delete in its row (the Actions column).",
      ],
    },
    {
      heading: "Steps: add a button, a link and the send date to an email",
      asks: ["how do I add a call to action button to my email", "how do I remove a link from my email", "how do I put the send date in an email"],
      steps: [
        "Open CRM & Marketing → Outreach → Campaigns and click + New campaign. Under Start your email, pick one of the layouts. Every one opens in your colors and fonts with your logo and footer already on it. Pick one, then change anything.",
        "To add a button, click Add a call-to-action (the insert box is called SPARK · INSERT CTA). Type the button's words and where it goes, and insert it.",
        "To make words a link, select them and click the link button, then type the address. To take a link away again, select the words and click Remove link.",
        "To put something personal in the email, open the merge tag picker. Send date, under Campaign, fills in the date the campaign is sent. The other tags fill in the contact's own details.",
        "Send yourself a test before the real send, then see Create and send an email campaign for the rest.",
      ],
    },
    // 17 Nov 2026 (question bank from the screens): pages/settings/SenderDomainPage.tsx (Email Sender Domain),
    // SparkSenderDomainsPage.tsx (Sender setup), SparkCampaignComposerModal.tsx (From, Signature, Reply-to),
    // SparkDeliverabilityPage.tsx (Sender domain auth, Suppressed addresses), SparkSignaturesPage.tsx.
    {
      heading: "Steps: add and verify your own domain on the Email Sender Domain page",
      asks: ["where do I verify my email domain", "how do I add the dns records for my email", "how do I send campaigns from my own domain name"],
      steps: [
        "Open Account menu (top right) → Business settings → Email Sender Domain. This page is for your normal email (campaigns and the emails the platform sends for you), so people see your own domain in the From line. It is not the cold sending domain for leads and not your website's domain.",
        "The line at the top says where email goes from today: Sending from your domain, or Sending from platform default until you add and verify your own.",
        "Click Add domain. In the box Add sender domain, type your business domain under Domain or sender email (for example example.com, or a full sender address at that domain, and the domain is taken from it). Display name and Reply-to are optional. Click Register.",
        "Click the domain in the list. Under Publish these DNS records at your registrar are 4 records: SPF, DKIM 1, DKIM 2 and DMARC, each with a Host and a Value and a copy button beside each.",
        "Add those 4 records where your domain is managed (the company you bought the domain from, or whoever looks after your website). Email to web admin opens an email with all four written out, ready to send to that person.",
        "Back on the page, click Verify. A green tick shows on each record that was found. All records verified. You can now set this domain as your default means it is done.",
        "If it says Some records aren't published yet, wait and click Verify again: DNS changes can take up to 24 hours.",
        "Click Set default so your email goes out from this domain. A star marks the default in the list.",
      ],
    },
    {
      heading: "Steps: change your default sender domain, or deactivate one",
      asks: ["how do I remove my sender domain", "how do I switch which domain my email comes from", "how do I go back to the default sender"],
      steps: [
        "Open Account menu (top right) → Business settings → Email Sender Domain. The list on the left shows each domain as Verified, Pending or Failed, with a star on the default; the header counts how many are verified.",
        "To send from another domain, click it and click Set default. The button only shows on a Verified domain that is not the default already.",
        "To stop using a domain, click it and click Deactivate, then confirm. Future emails fall back to the platform default address until you set another default.",
        "Verify runs the check again at any time; the line under the domain's name says when it was last checked.",
        "There is no rename: to fix a mistyped domain, deactivate it and click Add domain again.",
      ],
    },
    {
      heading: "Steps: add a sender with Add sender (an IDA address or your own business email)",
      asks: ["how do I add a from address", "what is the difference between the two sender options", "how do I get a sending address without touching dns"],
      steps: [
        "Open Settings (the gear) → SPARK → Senders. The page is called Sender setup. Click Add sender (top right): How should your emails arrive? opens with two ways.",
        "The first way gives your business its own address on our email domain. It takes about a minute and works straight away, with nothing to add to your own domain. Pick the word that goes before the @ under Your address, type The name people see, check the preview and click Create this address. Replies go to the reply address you set on a campaign, because this address has no mailbox of its own.",
        "The second way is Send from my own business email (Recommended), seven short steps. Under Send emails from, type an address on your own domain (not a Gmail or Outlook address). Under Send replies to, keep the address you just entered or type a real mailbox you read. Under Show this name, type the name people see.",
        "It then checks that the reply address can receive mail (Check now), and shows four records that go on your domain. If we hold your domain's DNS, click Add the records for me; otherwise click Copy all four or Email these to my web admin and have them added where your domain is managed.",
        "Click I've added them: check. Records take a few minutes to spread, and waiting is not a failure. The last step switches sending on, and the address is saved as the one your campaigns go out from.",
        "You can move from the first way to your own business address later without losing your contacts, campaigns or history: click Change on the line that says where you are sending from.",
      ],
    },
    {
      heading: "Steps: set a default sender, check its records, or remove a sender",
      asks: ["how do I delete a sender", "how do I make one sender the default", "my sender says waiting"],
      steps: [
        "Open Settings (the gear) → SPARK → Senders and scroll below the cold email card to Your sending addresses and Domains they send from. Each shows Ready, Waiting or Failed, and a star on the default.",
        "Click a sender or a domain on the left to open it on the right.",
        "Check now looks up its records again. Add records for me adds them for you, which only works for a domain whose DNS we hold; otherwise the records to add by hand are listed below.",
        "Use by default makes it the address your campaigns go out from. It shows once the domain is Ready and is not the default already.",
        "Remove asks Remove this sender? and takes it away. Emails then go back to using the platform's own address.",
        "These are the senders for campaigns, newsletters and journeys. Your cold emails to leads never use them: they go out from the card Sending domain for Cold Emails higher on the same page.",
      ],
    },
    {
      heading: "Steps: pick the From address, the reply-to and the signature on one campaign",
      asks: ["how do I change who a campaign is from", "how do I set a different reply address for one email", "how do I add my signature to a campaign"],
      steps: [
        "Open CRM & Marketing → Outreach → Campaigns and open the campaign (or click + New campaign).",
        "Under From, choose one of your senders from Pick a sender. The list holds the addresses you added in Settings (the gear) → SPARK → Senders. A link to Senders sits under the box when you have none.",
        "Under Signature, pick one of your signatures, or None. Your default signature is picked for you on a new campaign. Signatures are made in Settings (the gear) → SPARK → Signatures.",
        "Reply-to (optional) is where an answer goes when someone hits Reply. Leave it empty and replies go to the From address.",
        "Click Save draft. The From address, signature and reply-to are kept with this campaign only; other campaigns keep their own.",
      ],
    },
    {
      heading: "Steps: edit or delete a signature, or change the default one",
      asks: ["how do I change my email signature", "how do I delete a signature", "how do I make a different signature the default"],
      steps: [
        "Open Settings (the gear) → SPARK → Signatures. Each row shows the Name, a Preview and whether it is the Default.",
        "Click Edit in the row's Actions to change the Name or the Body. The Live preview shows it as recipients will see it. You can type merge tags like {{first name}} or {{my business name}} in the Body.",
        "Click Set default on a row, or tick Set as default signature while editing, to have it picked automatically on a new campaign.",
        "Click Delete and confirm to remove one. Campaigns that used it fall back to the default signature.",
        "A signature is the closing words of an email. The address an email comes from is a sender, set in Settings (the gear) → SPARK → Senders.",
      ],
    },
    {
      heading: "Steps: send a text message (SMS) campaign",
      asks: ["how do I text my whole list", "how do I send a text blast", "can I send sms to my customers"],
      steps: [
        "Open CRM & Marketing → Outreach → Campaigns and click + New campaign. Pick SMS (Short, fast, about 160 characters a part). You cannot switch a campaign between email and text later.",
        "Type the Campaign name, pick the Recipients (list) and write the message. A long message, or one with an emoji, counts as more than one text.",
        "Click Save draft, then Schedule or Send now, the same as an email.",
        "Texts go out only after the phone carrier has approved your number: Account menu (top right) → All settings → Phone & texting shows where that stands. Texts send on SPARK Pro and Business; on Standard texting is an add-on.",
        "A person who replied STOP is never texted again, and your quiet hours apply to every text.",
      ],
    },
    {
      heading: "Steps: archive, restore or reuse a campaign (deleting: what exists today)",
      asks: ["how do I delete a campaign", "how do I get an archived campaign back", "how do I hide old campaigns"],
      steps: [
        "Open CRM & Marketing → Outreach → Campaigns and click the campaign to open its window.",
        "A campaign has no Delete button. To put one away, click Archive in the window's header: its status becomes Archived (put away) and it keeps its sends and numbers.",
        "To bring it back, open the archived campaign and click Restore.",
        "Mark ready and Back to draft move a campaign between Ready and Draft. Edit opens it in the composer again.",
        "A campaign that was already sent cannot be unsent: an email cannot be taken back once it goes.",
      ],
    },
    {
      heading: "Steps: check deliverability and the list of addresses that are never emailed",
      asks: ["where is my suppression list", "how do I email someone who bounced again", "how do I check my spf and dkim"],
      steps: [
        "Deliverability has no row of its own in the menu. Open Help, open the How To called Email sending limits and a paused sender, and click Open Deliverability. When your marketing email is paused, What to clean on the red line under each CRM & Marketing page's header opens it too.",
        "The Sending limits card is at the top. Under it are Sent, Delivery %, Open %, Click %, Bounce % and Complaint % for the dates you pick, and Daily volume + engagement.",
        "Sender domain auth checks a domain's records: type your domain (yourdomain.com) and run the check. Status reads Ready or Needs setup, and each record reads Found or Not published. View records to publish opens the records to add.",
        "Suppressed addresses lists every address that is never emailed, with the Reason and the date. Hard bounces, spam complaints and unsubscribes are added by themselves.",
        "To let an address get email again, click Release on its row and confirm. Only release an address you know is good and a person who asked to hear from you.",
        "This list is about email addresses. Blocking a company from your lead searches is a different list: Suppressed Domains in CRM & Marketing → Leads → Lead Inbox.",
      ],
    },
  ],
};
