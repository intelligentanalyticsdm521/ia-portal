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
  ],
};
