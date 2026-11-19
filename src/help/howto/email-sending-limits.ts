import type { HelpTopic } from "./types";

// Email sending limits (knowledge-base/walks/MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10.html, item 5.6;
// built 16 Nov 2026 for the AWS switch, PLAN_IDA_WORK row 11.1; Gate B). Words read 16 Nov 2026 from:
//   src/components/spark/SendingLimitsCard.tsx            the Sending limits card (screen 1)
//   src/components/spark/SendingPausedBanner.tsx          the paused line on every CRM & Marketing page (screen 2)
//   src/lib/emailSending.ts                               pausedWords, nearLimitWords, NEVER_PAUSED
//   src/components/spark/SparkCampaignComposerModal.tsx   Send now, Schedule for tomorrow, Pick a smaller list (screen 3)
//   LUMEN src/routes/campaigns.js                         the send-limit sentence
//   iadm-webhooks src/shared/messaging/send-guard.js      the numbers (3% / 0.08%, 7 days, 20,000 a day, Free 500)
// The Tour and Self Guided are journeys/content/emailSendingLimits.ts (CRM & Marketing, section Sending limits).
// IDA staff's Email senders page is one of the platform team's own pages, which Help leaves out.
export const TOPIC: HelpTopic = {
  id: "email-sending-limits",
  group: "spark",
  title: "Email sending limits and a paused sender",
  short: "Sending limits",
  answer:
    "Every business has its own email sending limits: marketing emails a day and an hour, and the share of emails that may bounce or be marked as spam before marketing pauses by itself. A send in {path} is checked against them, and the Sending limits card at the top of Deliverability shows them (Open Deliverability below, or What to clean on the paused line). Invoices, receipts, booking and sign-in emails are never counted or paused.",
  learn: "To learn how your sending limits work:",
  path: ["CRM & Marketing", "Outreach", "Campaigns"],
  open: { label: "Open Deliverability", route: "/app/services/spark_deliverability" },
  tour: ["spark.sending_limits", "spark.sending_paused", "spark.sending_more_than_left"],
  selfGuided: ["spark.sending_limits"],
  asks: [
    "how many emails can I send a day",
    "what are my sending limits",
    "why is my marketing email paused",
    "my campaigns are paused",
    "why can't I send my campaign",
    "send now is greyed out",
    "turn my email back on",
    "what is my bounce rate limit",
    "what is a spam complaint rate",
    "my send is bigger than what is left today",
  ],
  minutes: 3,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What the limits are",
      asks: [
        "do invoices count against my email limit",
        "do receipts and booking emails count",
        "how many marketing emails a day on my plan",
        "how many emails an hour",
        "daily email cap",
        "email limit on the free plan",
        "when does my daily email count reset",
        "how many bounces before email pauses",
        "3% bounced or 0.08% complaints",
        "what is a spam complaint",
        "can another business's bad list stop my email",
        "is there a cap on how much email i can send",
      ],
      text: [
        "Every business sends from IDA's shared email service, so each one has its own limits and its own report card: one business's bad list can never stop everyone else's mail.",
        "Marketing emails a day: your SPARK plan's emails a month, up to 20,000 a day (Free: 500 a day). It resets at midnight UTC. Marketing emails an hour: up to 10,000 (Free: 250).",
        "Bounced and spam complaints: the share of the emails you sent over the last 7 days that bounced, or that people marked as spam. Marketing pauses by itself at 3% bounced or 0.08% complaints, before it could hurt everyone's sending.",
        "Invoices, receipts, booking and sign-in emails are not counted against these limits and are never paused.",
      ],
    },
    {
      heading: "See your limits",
      asks: [
        "where do i see my sending limits",
        "sending limits card",
        "how many emails have i sent today",
        "how many emails do i have left today",
        "marketing emails today",
        "this hour on the sending limits card",
        "check my bounce rate",
        "bounced last 7 days",
        "spam complaints last 7 days",
        "am i close to being paused",
      ],
      steps: [
        "Open Deliverability (the Open Deliverability button here, or What to clean on the paused line). The Sending limits card is at the top.",
        "Marketing emails today shows what you sent of your daily limit; This hour shows what you sent of your hourly limit, with your plan under it.",
        "Bounced (last 7 days) and Spam complaints (last 7 days) show your two rates, each with the line where marketing pauses.",
        "When one is close, the card says what to clean: remove addresses that bounce and people who did not ask to hear from you before your next campaign.",
      ],
    },
    {
      heading: "When your marketing email is paused",
      asks: [
        "it says your marketing email is paused",
        "what to clean",
        "red line under the header on every marketing page",
        "sending is paused for this business",
        "why is send now off",
        "how do i get my email unpaused",
        "who turns my sending back on",
        "how long is my email paused for",
        "do invoices still go out while marketing is paused",
        "are my journeys on hold",
        "clean out addresses that bounced",
        "why did my campaigns stop going out",
        "i got an email saying my marketing is paused",
      ],
      steps: [
        "Every CRM & Marketing page shows a red line under its header: Your marketing email is paused, with the numbers that paused it. You are also emailed.",
        "Campaigns and journeys are on hold, and a campaign's Send now is off: Sending is paused for this business. Invoices, receipts, booking emails and sign-in emails still go out.",
        "Click What to clean. On Deliverability, remove the addresses that bounced and anyone who did not ask to hear from you.",
        "IDA reviews your account and turns sending back on; you are emailed when it is. The bounce and complaint count starts again from then.",
      ],
    },
    {
      heading: "A send bigger than what is left",
      asks: [
        "schedule for tomorrow",
        "pick a smaller list",
        "this send is too big",
        "my campaign is bigger than what is left today",
        "nothing was sent and the campaign says why",
        "can still go out today message",
        "send to more people than i have left today",
        "my campaign went over the hourly limit",
      ],
      open: { label: "Open Campaigns", route: "/app/services/spark_campaigns" },
      steps: [
        "If you click Send now on a campaign bigger than what can still go out today (or this hour), nothing is sent. The campaign says: This send is (so many) emails and (so many) can still go out today.",
        "Click Schedule for tomorrow: Schedule opens with tomorrow at this time filled in. Click Confirm schedule.",
        "Or click Pick a smaller list: Recipients (list) is picked out, so you can choose fewer people now.",
      ],
    },
  ],
};
