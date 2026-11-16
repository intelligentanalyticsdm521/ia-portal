import type { HelpTopic } from "./types";

// The 28 Oct 2026 screen (scope SCOPE_NEWSLETTER_SCHEDULER_2026-10-28). Words
// checked against src/pages/spark/SparkNewsletterPage.tsx (header, columns,
// row menu, the confirm questions), src/design/ui/NewsletterSchedule.tsx
// (Newsletter settings, Newsletter schedule), src/lib/newsletterSchedule.ts,
// src/design/ui/StudioTemplatePicker.tsx (the start screen every studio shares) and
// src/design/ui/DesignBuilder.tsx (the builder's bar), 31 Oct 2026.
export const TOPIC: HelpTopic = {
  id: "newsletter-studio",
  group: "spark",
  title: "Write, publish and schedule your newsletter",
  short: "Newsletter Studio",
  answer:
    "Newsletter Studio is where you write your recurring newsletter, issue by issue, and send it to your email list and your website. It lives in {path}. That page lists your issues with their status and when each goes out, and holds Newsletter settings and the Schedule.",
  learn: "To learn how to write and send one:",
  path: ["CRM & Marketing", "Outreach", "Newsletter Studio"],
  open: { label: "Open Newsletter Studio", route: "/app/services/spark_newsletter" },
  tour: ["spark.spark_newsletter"],
  selfGuided: ["spark.spark_newsletter"],
  asks: [
    "how do I write a newsletter",
    "how do I publish a newsletter to my website",
    "how do I schedule my newsletter",
    "where are newsletter settings",
    "what is newsletter settings",
    "how do I post my newsletter to my website now",
    "how do I add a website post to my newsletter",
    "how do I send my newsletter now",
    "how do I send a test of my newsletter",
    "where is the newsletter",
  ],
  minutes: 7,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What it is",
      text: [
        "A newsletter is a regular issue your audience expects: monthly news, tips, offers. Each issue can go out as an email to your list, as a post on your website, or both.",
        "An issue is Draft while you write it, Published once you approve it (it then waits in the schedule's queue), and Sent once its email has gone. The schedule sends the oldest published issue that hasn't been sent, each time it comes round.",
      ],
    },
    {
      heading: "Set it up once",
      steps: [
        "Open CRM & Marketing → Outreach → Newsletter Studio.",
        "Click Newsletter settings.",
        "Under Where it goes, pick Email only, Website only or Both.",
        "Under Email list, pick who gets the email (the list named Newsletter is picked first).",
        "Under On your website, check the Category and the Tag every newsletter post gets.",
        "Under Reminders when nothing is published before a scheduled send, click + Add a reminder and set the hours before. Click Save.",
        "Click the Schedule button next to it (it reads Schedule: none until you set one).",
        "Pick None (send manually), Weekly, Every other week, Monthly or Custom, and the day.",
        "Set Website post at and Email at, in your business's own clock. Click Save.",
      ],
    },
    {
      heading: "Write an issue",
      steps: [
        "Click + New issue.",
        "Newsletter Studio opens on the start screen every studio has: pick a template under Start your issue and press Load (Monthly newsletter, the ready-made issues, your saved templates, or a past issue as a copy under Your templates), or press Start from an empty issue. To start from a post on your website, press + Website post on the list instead.",
        "Write the issue in the Design Studio: widgets on the left (click one to add it, or drag it onto the issue), the issue in the middle, and the selected part's Content, Style and Advanced on the right. View as shows it in the main inboxes and on a phone.",
        "The builder is for a tablet or computer. On a phone it says Open this on a tablet or computer, with Email me the link and Or ask IDA to change it.",
        "Click Send me a test to get it in your own inbox, exactly as a subscriber would.",
        "Click Save draft to keep it as a draft, or Publish to approve it into the schedule's queue. Its Goes out column then shows the website time and the email time it will take.",
        "Save as template keeps this issue's design; next time it is on the start screen under Your templates.",
      ],
    },
    {
      heading: "Start from a website post",
      steps: [
        "Click + Website post (its hover text says Start a new issue from a post on your website).",
        "Pick a post. It is re-formatted for email and opens in Newsletter Studio for you to check.",
        "Click Save draft or Publish.",
      ],
    },
    {
      heading: "An issue's ... menu",
      text: [
        "Open opens the issue. Send me a test mails it to you. Send now sends it to your list now, whatever the schedule; it asks first, because an email cannot be taken back. Post to my website now puts it live on your website with your Category and Tag; it asks first too. Back to draft takes a published issue out of the queue. Delete, in red, asks first; an issue already on your website, or one a send was built from, can't be deleted.",
      ],
    },
  ],
};
