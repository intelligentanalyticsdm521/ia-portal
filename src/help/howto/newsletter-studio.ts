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
    "where does my newsletter go on my website",
    "which page does my newsletter post to",
    "how do I send my newsletter now",
    "how do I send a test of my newsletter",
    "where is the newsletter",
    "how do I make my newsletter a post",
    "what does publish with the newsletter do",
  ],
  minutes: 9,
  updated: "2026-11-17",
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
        "Under On your website, check the Category and the Tag every newsletter post gets. Both start as Newsletter: type your own (for example the name of your newsletter) if your posts use another. On a website built in Website Studio, each issue goes on your Newsletters page (see Where your newsletter goes on your website).",
        "Under Reminders when nothing is published before a scheduled send, click + Add a reminder and set the hours before. Click Save.",
        "Click the Schedule button next to it (it reads Schedule: none until you set one).",
        "Pick None (send manually), Weekly, Every other week, Monthly or Custom, and the day.",
        "Set Website post at and Email at, in your business's own clock. Click Save.",
      ],
    },
    {
      heading: "Write an issue",
      asks: ["how do I write a newsletter", "write a newsletter issue"],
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
    // Newsletter from a post (approved by Brandon 17 Nov 2026; words read from src/arion/sites/PostsHub.tsx,
    // NewsletterPostBox.tsx, newsletterPost.ts, design/ui/DesignBuilderDoor.tsx and pages/spark/SparkNewsletterPage.tsx).
    {
      heading: "Steps: newsletter posts on your Newsletters page",
      asks: ["how do I write my newsletter as a post", "what does publish with the newsletter do", "how do I make an issue from a post on my newsletters page"],
      steps: [
        "Open CRM & Marketing → Outreach → Newsletter Studio and press + New post (or open Digital Presence → Website → Posts and press + New post). You need a posts page that lists Newsletter issues, your Newsletters page; with no posts page yet, Create your blog page first opens Website Studio on one (under Basics, pick Newsletter issues).",
        "Set up the post opens with Landing page on your Newsletters page. Its Category and Tags are filled from Newsletter settings (On your website); change them for this post if you like: the post's own Category and Tags are the ones it keeps.",
        "The box This post is Issue #N of your newsletter says when it goes: Website, live as soon as you press Publish with the newsletter; Email, the slot's day and time, to your email list (with no schedule set, when you press Send now in Newsletter Studio). Open in Newsletter Studio opens the list there.",
        "Type the Title (it is the email's subject too), the Summary and the rest, then press Next: choose a template and pick one, or Start from an empty post. The post is made as a draft, and it is the next issue in Newsletter Studio, a Draft.",
        "Build the issue's body in Website Studio, the editor every post uses. Its top bar reads Save draft and Publish with the newsletter.",
        "Save draft keeps the post a draft and the issue a Draft, and makes the issue's email from the post again. Send me a test in the post's Details box mails you that email, exactly as a subscriber gets it.",
        "Publish with the newsletter publishes the post (dated now), publishes your website (your pages as saved, and this post), so the post is live right away, and makes the issue Published: it waits in the schedule's queue, and only the email waits for its time.",
        "The email is made from the post for inboxes: one 600px column, your logo on top, the unsubscribe footer, pictures at their full address, links in full, and a Read it on our website button to the post. It follows the post every time you save the post, until you change the email in Newsletter Studio.",
        "In Newsletter Studio the issue's row says From your Newsletters page. Its ... menu has Open (the email) and Open the post (Website Studio). If you changed the email there and then the post, the row says The post changed after you edited the email, with Refresh from the post: the email is made from the post again, and follows it from then on.",
      ],
    },
    // D-NEWSLETTER-TO-STUDIO-SITE (17 Nov 2026): a website built in Website Studio gets the issue on its Newsletters page.
    {
      heading: "Steps: where your newsletter goes on your website",
      asks: ["how does my newsletter get on my website", "where does my newsletter show on my website"],
      steps: [
        "A website built in Website Studio: each issue becomes a post on your Newsletters page, the posts page that lists Newsletter issues (Digital Presence → Website → Posts shows it). It gets your Category and Tag from Newsletter settings.",
        "Save draft keeps the issue there as a draft post, so its web address exists from the first save. When its slot comes (Website post at), or you press Post to my website now, the post is published.",
        "A published post shows on your live website the next time you publish it: press Publish now at the top of Digital Presence → Website → Posts (or Publish in Website Studio). Until then, Posts says it goes on your website the next time you publish.",
        "No posts page lists Newsletter issues: the issue goes on your first posts page, and the issue's activity says which one. To keep issues together, make a posts page that lists Newsletter issues (the How To Set up your blog page with IDA: under Basics, pick Newsletter issues).",
        "No posts page at all: the issue is not posted, and Newsletter Studio says to add one first.",
        "A WordPress website: the issue is a post on your WordPress site, as before.",
      ],
    },
    // Gate B+ (17 Nov 2026): what IDA Basic walks through, one step at a time, for "I'm having problems with my newsletter".
    {
      heading: "Troubleshooting: your newsletter",
      steps: [
        "The issue is not on your website: open CRM & Marketing → Outreach → Newsletter Studio → Newsletter settings and check Where it goes is Website only or Both. On a website built in Website Studio the issue is a post on your Newsletters page: open Digital Presence → Website → Posts and press Publish now to put it on your live website.",
        "It went on the wrong posts page, or with the wrong category: make a posts page that lists Newsletter issues (Digital Presence → Website → Posts), and in Newsletter settings type your own Category and Tag under On your website. A post already made keeps its page; change its category in its Details.",
        "Nothing went out by itself: the Schedule button reads Schedule: none until you set one, and only a Published issue goes (a Draft waits). The issue's Goes out column shows the slot it takes.",
        "The email did not arrive: Newsletter settings needs an Email list with people in it, and Send me a test shows the email as a real send. Emails and campaigns troubles are in the How To Send an email campaign.",
        "Your newsletter post is not sending: open the post in Digital Presence → Website → Posts and check its box says This post is Issue #N of your newsletter (only a post on your Newsletters page is an issue; a Blog or Portfolio post never is). Then press Publish with the newsletter: Save draft keeps the issue a Draft, and a Draft never goes. In Newsletter Studio its Status then reads Published and Goes out shows the email time; Schedule: none means it goes only when you press Send now.",
        "The email does not show your latest change to the post: you changed the email in Newsletter Studio, so it keeps your changes. Its row says The post changed after you edited the email: press Refresh from the post.",
        "The issue's activity says its post is not on your website any more: the post is in the trash. Open Digital Presence → Website → Posts, press Trash, then Restore on the post, and press Post to my website now on the issue's ... menu (or wait for its slot).",
        "The post did not go live when you pressed Publish with the newsletter: the message says your website did not publish and why. Press Publish now at the top of Digital Presence → Website → Posts. A post dated later shows at the first Publish after its date.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    {
      heading: "Start from a website post",
      steps: [
        "Click + Website post (its hover text says Start a new issue from a post on your website).",
        "Pick a post: your WordPress posts, and the Blog and Portfolio posts of your website built in Website Studio (a post on your Newsletters page is already an issue). It is re-formatted for email and opens in Newsletter Studio for you to check.",
        "Click Save draft or Publish.",
      ],
    },
    {
      heading: "An issue's ... menu",
      text: [
        "Open opens the issue (an issue written as a post on your Newsletters page reads Open (the email), with Open the post beside it, which opens the post in Website Studio). Send me a test mails it to you. Send now sends it to your list now, whatever the schedule; it asks first, because an email cannot be taken back. Post to my website now publishes it on your website with your Category and Tag (on a website built in Website Studio, it shows at your next Publish); it asks first too. Back to draft takes a published issue out of the queue. Delete, in red, asks first; an issue already on your website, or one a send was built from, can't be deleted.",
      ],
    },
  ],
};
