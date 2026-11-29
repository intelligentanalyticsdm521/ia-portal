// journeys/content/emailSendingLimits.ts: Gate B for the email sending limits screens
// (knowledge-base/walks/MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10.html, item 5.6; built 16 Nov
// 2026 for the AWS switch, PLAN_IDA_WORK row 11.1). A section of the CRM & Marketing
// walkthrough: the Sending limits card on Deliverability, the paused banner, and the
// send-limit sentence on a campaign's Send now.
//
// Words read 16 Nov 2026 from src/components/spark/SendingLimitsCard.tsx,
// src/components/spark/SendingPausedBanner.tsx, src/lib/emailSending.ts (pausedWords,
// nearLimitWords, NEVER_PAUSED), src/components/spark/SparkCampaignComposerModal.tsx (Send
// now, "Sending is paused for this business.", Schedule for tomorrow, Pick a smaller list)
// and LUMEN src/routes/campaigns.js (the send-limit sentence). The numbers are iadm-webhooks
// send-guard.js defaults: pause at 3% bounced or 0.08% complaints over the last 7 days.
// IDA staff's Email senders page is one of the platform team's own pages, which Help leaves out.
import type { JourneyStep } from "../types";

const DELIVERABILITY = "/app/services/spark_deliverability";
const CAMPAIGNS = "/app/services/spark_campaigns";
const SECTION = "Sending limits";

export const SENDING_LIMITS_FIRST_STEP = "spark.sending_limits";

export const SENDING_LIMITS_STEPS: JourneyStep[] = [
  {
    id: SENDING_LIMITS_FIRST_STEP, label: "Your sending limits", sectionLabel: SECTION, route: DELIVERABILITY,
    keywords: ["sending limits", "how many emails can I send today", "daily email limit", "hourly email limit", "bounce rate limit", "spam complaint rate"],
    explain: {
      title: "Sending limits, at the top of Deliverability",
      body: "Every business sends from IDA's shared email service, so each has its own limits and its own report card. The Sending limits card shows your marketing emails today and this hour against your limits (your plan's emails a month is your daily limit, up to 20,000 a day; it resets at midnight UTC), your plan, and your bounce and spam complaint rates over the last 7 days next to the line where marketing pauses (3% bounced, 0.08% complaints). Invoices, receipts, booking and sign-in emails are never counted or paused.",
      targetSelector: '[data-tour="sending-limits-card"]',
      placement: "bottom",
      whenMissing: "Deliverability opens from Settings (the gear), SPARK, Senders. The card shows once your sending numbers can be read.",
    },
    onPage: [
      { title: "Today and this hour", body: "Marketing emails sent today of your daily limit, and this hour of your hourly limit. A campaign bigger than what is left is stopped before anything goes, and tells you so.", targetSelector: '[data-tour="sending-limits-today"]', placement: "bottom" },
      { title: "Bounced and spam complaints", body: "The share of your emails that bounced, and that people marked as spam, over the last 7 days. When one gets close to its line the card says what to clean. At the line your marketing pauses by itself, before it can hurt everyone's sending.", targetSelector: '[data-tour="sending-limits-rates"]', placement: "bottom" },
    ],
    doIt: [
      { targetSelector: '[data-tour="sending-limits-card"]', route: DELIVERABILITY, advance: "next", waitForMs: 8000, title: "Read your limits", body: "Look at Marketing emails today and your two rates. Press Next.", placement: "bottom", whenMissing: "The card shows once your sending numbers can be read." },
    ],
  },
  {
    id: "spark.sending_paused", label: "When marketing is paused", sectionLabel: SECTION, route: DELIVERABILITY,
    keywords: ["marketing email is paused", "my campaigns are paused", "why can't I send my campaign", "sending is paused", "turn sending back on"],
    explain: {
      title: "When your marketing email is paused",
      body: "If too many of your emails bounce (3%) or are marked as spam (0.08%), your marketing email pauses by itself. Every CRM & Marketing page then says so in a red line under its header, with the numbers, and What to clean opens Deliverability. Campaigns and journeys are on hold and Send now is off (Sending is paused for this business.). Invoices, receipts, booking emails and sign-in emails still go out. You are also emailed. Remove the addresses that bounce and the people who did not ask to hear from you; IDA reviews your account and turns sending back on, and you are emailed again.",
      // D-TOUR768-CRM-STOP190 (29 Nov 2026): the red line when it shows, else the rates it watches, saying why.
      targetSelector: '[data-tour="sending-paused-banner"], [data-tour="sending-limits-rates"], [data-tour="sending-limits-card"]',
      placement: "bottom",
      whenMissing: "Your marketing email is not paused, so there is no red line to show. If it pauses, the line sits under the header of every CRM & Marketing page.",
    },
  },
  {
    id: "spark.sending_more_than_left", label: "A send bigger than what is left", sectionLabel: SECTION, route: CAMPAIGNS,
    keywords: ["send is too big", "emails left today", "send the rest tomorrow", "schedule for tomorrow"],
    explain: {
      title: "A send bigger than what is left today",
      body: "When you click Send now on a campaign bigger than what can still go out today (or this hour), nothing is sent and the campaign says how many emails the send is and how many can still go out. Schedule for tomorrow opens Schedule with tomorrow at this time filled in; Pick a smaller list takes you to Recipients (list) to choose fewer people now.",
      // D-TOUR768-CRM-STOP191 (29 Nov 2026): a campaign's row (Send now is inside it), saying when the sentence shows.
      targetSelector: '[data-tour="campaign-send-now"], [data-campaign-row], [data-tour="new-campaign"]',
      placement: "bottom",
      whenMissing: "This sentence shows inside a campaign, beside Send now, and only when the send is bigger than what is left today. A campaign's row opens it.",
    },
  },
];
