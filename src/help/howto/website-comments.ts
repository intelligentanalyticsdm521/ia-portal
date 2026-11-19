import type { HelpTopic } from "./types";

// 11 Nov 2026: comments off by default. Brandon: "They shouldn't even have comments on
// at all ... make sure our inhouse software has this flagged for turning it off
// automatically and then make sure posts are defaulted to off unless they turn them on."
// Words read from src/arion/pages/settings/PublishingSettings.tsx (CommentsCard) and
// src/arion/components/PageSettingsSheet.tsx (Allow comments on this post).
export const TOPIC: HelpTopic = {
  id: "website-comments",
  group: "arion",
  title: "Turn comments on or off on your website",
  short: "Comments",
  answer:
    "Comments on your website are off unless you turn them on. The switch is Allow comments, in {path}, on the Comments card. While it is off nobody can leave a comment anywhere on your website, and the platform checks every day and turns comments back off if anything on your website turns them on. When it is on, each post still starts with comments off: you switch them on for one post at a time.",
  learn: "To learn how to turn comments on or off:",
  path: ["Settings (the gear)", "ARION", "Publishing"],
  open: { label: "Open Publishing", route: "/app/services/arion_publishing" },
  tour: ["settings.arion_publishing"],
  selfGuided: ["settings.arion_publishing"],
  asks: [
    "how do I turn off comments",
    "turn on comments on my website",
    "stop comments on my blog",
    "allow comments on a post",
    "why can't people comment on my posts",
    "spam comments on my website",
    "where is the comments setting",
  ],
  minutes: 3,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What the setting does",
      asks: [
        "are comments on by default",
        "why are comments off on my website",
        "what the platform did",
        "why did comments turn back off",
        "daily check on comments",
        "a plugin turned comments back on",
        "do static pages take comments",
        "what happens when comments are on",
      ],
      text: [
        "Comments are off on every website we run unless the business turns them on. Most comments on a small business website are spam, and each one is something to read and delete.",
        "Off (the starting point): nobody can leave a comment anywhere on your website, on any post or page. Every day the platform checks your website. If a WordPress setting or another plugin has turned comments back on, it turns them off again and writes down what it changed. Those notes show on the Comments card under What the platform did.",
        "On: visitors can leave a comment on a post only after you switch comments on for that post. Every new post starts with comments off.",
        "A website that publishes static pages never takes comments, whatever the switch says.",
      ],
    },
    {
      heading: "Steps: turn comments on or off",
      asks: [
        "stop spam comments on my site",
        "allow comments switch",
        "disable comments everywhere",
        "let visitors comment on my website",
        "where is the comments card",
        "who turned comments off",
        "turned off by",
        "your website right now",
        "it says my website could not be reached",
        "does the comments switch save by itself",
        "block people from commenting",
      ],
      steps: [
        "Open Settings (the gear) → ARION → Publishing. Check that the website named at the top is the one you mean.",
        "Find the Comments card, under Tracking & scripts.",
        "Tick Allow comments to turn comments on, or untick it to turn them off. It saves as soon as you click it: the box says Saving..., then a line under it says what your website now does.",
        "Your website right now says what your website holds after the change, for example comments off, nothing open to comments.",
        "If your website could not be reached, the card says so in plain words. Your choice is kept, and it is sent to your website again at the next daily check.",
        "Under the switch, the line Turned off by (a name), (a date) says who changed it last. What the platform did lists the last few things it changed on your website.",
      ],
    },
    {
      heading: "Steps: allow comments on one post",
      asks: [
        "open comments on a single post",
        "allow comments on this post",
        "page settings about this post",
        "close comments on one post again",
        "why does my post have no comments switch",
        "comments on a post built in website studio",
        "no comment box under my post",
      ],
      text: [
        "This is for a WordPress website not built in Website Studio. A website built in Website Studio publishes its posts as its own pages, which have no comment box.",
      ],
      steps: [
        "First turn comments on for your website (the steps above). Until then a post has no comments switch.",
        "Open Digital Presence → Website → Posts and open the post.",
        "Press Page settings and scroll to About this post.",
        "Tick Allow comments on this post. It saves as soon as you click it. Untick it to close comments on that post again.",
      ],
    },
    {
      heading: "Good to know",
      asks: [
        "what are pingbacks",
        "are pingbacks on",
        "do old posts reopen when i turn comments back on",
        "who gets emailed about a new comment",
        "approve or delete a comment",
        "a comment is waiting email",
        "does turning comments off close every post",
      ],
      text: [
        "Pingbacks (the notes other websites leave when they link to you) stay off even while comments are on. They are almost all spam.",
        "Turning comments off closes them on every post at once, including posts you had switched on. Turning them back on does not reopen those posts: switch each one on again.",
        "While comments are on, your website emails its own address when a comment is waiting, so you can approve or delete it.",
      ],
    },
  ],
};
