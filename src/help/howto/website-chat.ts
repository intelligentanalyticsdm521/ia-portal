import type { HelpTopic } from "./types";

// Ask your business, Phase 1 and Phase 2 (SCOPE_ASK_YOUR_BUSINESS_2026-11-15; approved mockup
// walks/MOCKUP_ASK_YOUR_BUSINESS_2026-11-15.html). Words checked against
// src/components/spark/WebsiteChatSettings.tsx and src/pages/spark/SparkLeadSourcesPage.tsx
// (Website chat), 15 Nov 2026; IDA Basic for websites added 16 Nov 2026.
export const TOPIC: HelpTopic = {
  id: "website-chat",
  group: "spark",
  title: "Set up your website chat: your name, your colors, your button",
  short: "Website chat",
  answer:
    "Your website chat is the bubble on your website. It lives in {path}, under Website chat. That card sets how it looks (your name, icon, colors, greeting, position and pages), how it replies (IDA Intake: your own products and services, then your button; or, on SPARK Pro, IDA Basic for websites: answers to typed questions from your own answers and pages), and your button and wording, with a live preview beside it.",
  learn: "To learn how to set it up:",
  path: ["CRM & Marketing", "Leads", "Lead sources"],
  open: { label: "Open Lead sources", route: "/app/services/spark_lead_sources" },
  tour: ["spark.spark_lead_sources"],
  selfGuided: ["spark.spark_lead_sources"],
  asks: [
    "how do I set up my website chat",
    "how do I change the chat bubble",
    "how do I white label the chat",
    "how do I change the chat color",
    "how do I change the chat name",
    "how do I hide the chat on a page",
    "how do I change the chat greeting",
    "how do I change the button in the chat",
    "what is IDA Intake",
    "what is IDA Basic for websites",
    "how do I make my chat answer questions",
    "how do I add answers to my chat",
    "how do I stop the chat quoting prices",
    "can I hide powered by IDA AI",
  ],
  minutes: 7,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      asks: ["where do website chats land", "what is the bubble in the corner of my website", "does ida intake use ai or usage", "can i turn off powered by ida ai", "live chat widget for my site", "does the chat wear my own name and colors"],
      text: [
        "The website chat is a bubble in the corner of your website. Every conversation lands in your Lead Inbox and your Conversations inbox, and you answer from the lead.",
        "It wears your own name and colors. It answers with IDA Intake: the products and services on your own website as buttons, a short answer with the page, then your wording and your button. IDA Intake uses no AI and no usage.",
        "Powered by IDA AI shows at the bottom of every chat, on every plan. It cannot be turned off.",
      ],
    },
    {
      heading: "Look: your white label",
      asks: ["move the chat bubble to the left side", "bottom right or bottom left", "name shown on the chat", "just a question mark instead of a name", "use my logo as the chat icon", "upload a mark for the chat", "pick another color for the chat", "change the first thing a visitor reads", "show the chat only on these pages", "keep the chat off my careers page", "every page except these", "add a page box and remove", "match the chat to my brand colors"],
      steps: [
        "Open CRM & Marketing → Leads → Lead sources. Under Website chat, find your website; its settings open under it.",
        "Under Name on the bubble, pick Ask with your business name, A name I choose (type it), or Just a ?. With just a ?, the open chat's header shows your business name.",
        "Under Icon, pick My logo (from My Brand), My mark (click Upload a mark for a small square picture) or A ?.",
        "Under Color, pick one of your My Brand colors, or click Pick another color. The words on the bubble turn dark on a light color so they stay readable.",
        "Type your Greeting: the first thing a visitor reads.",
        "Under Where on the screen, pick Bottom right or Bottom left.",
        "Under Pages it shows on, pick Every page, Only these pages or Every page except these. For a list, type a page address like /careers/ in the Add a page box and click Add page; Remove takes one away.",
      ],
    },
    {
      heading: "How your chat replies",
      asks: ["ida intake or ida basic for websites which one", "which chat reply choice uses ai", "how much usage does one chat answer use", "why is ida basic for websites locked", "which plan answers typed questions on my website", "what does a new business's chat start on", "does my chat still work below spark pro"],
      text: [
        "You pick one. IDA Intake (every plan with website chat): visitors pick or type what they need, and your chat answers with your own short line and your button. No AI, 0 usage.",
        "IDA Basic for websites (SPARK Pro and up): your buttons still come first and use no usage; a typed question gets an answer from your own answers and your website, with a link to the right page. Each answer from your website uses 1 unit of your AI usage. Below SPARK Pro it shows locked, and your chat keeps working as IDA Intake.",
        "A new business starts on IDA Intake. Picking IDA Basic for websites and clicking Save turns it on.",
      ],
    },
    {
      heading: "IDA Basic for websites",
      asks: ["add an answer to my chat", "+ add an answer button", "your answers on the chat card", "answer from my website", "never quote a price switch", "after how many answers go back to ida intake", "edit or remove one of my chat answers", "which answers show as buttons when the chat opens", "what the chat says when my pages do not say", "will the chat make up a fact or a review", "a visitor asks for a real person", "teach my chat my common questions", "link a chat answer to a page"],
      steps: [
        "Under How your chat replies, pick IDA Basic for websites.",
        "Under Your answers, click + Add an answer. Type a question your visitors ask and your answer in your own words, pick the page it links to (or No link) and click Add. Edit changes one; Remove takes one away. Each is saved at once. Your answers are used first, word for word, and use no AI usage; the first two show as buttons when the chat opens.",
        "Answer from my website is on: IDA reads your own pages and links the visitor to the right one (the answer shows From: and the page). When your pages do not say, it says it doesn't know and offers your button. It never makes up a fact, never gives an email address and never quotes or makes up a review.",
        "Never quote a price: off, a price is said only when you wrote it in Your answers or on your pages; on, every price question gets your wording and your button instead.",
        "Under After how many answers, go back to IDA Intake, pick 3, 5, 10 or No limit. A new business starts at 5. After that many answers your chat shows your wording and your button, then goes on as IDA Intake: it never stops.",
        "Any visitor who asks for a person gets your button straight away.",
        "Click Save. Your website answers on the next page load.",
      ],
    },
    {
      heading: "Your button and wording",
      asks: ["call book or my own button in the chat", "change the line above the chat button", "book your consultation here wording", "add a get a free quote button to the chat", "why does my phone number show as a second button", "point the chat button at my booking page link", "chat call to action"],
      steps: [
        "Under Your button, pick Call (your phone from your profile), Book (type or keep your booking page link) or My own button (type its words and its link, for example Get a free quote and /contact/).",
        "When your profile has a phone number, it always shows as a second button.",
        "Under Your wording, type the line above your button, for example Get your free quote here. A new business starts with Book your consultation here.",
      ],
    },
    {
      heading: "IDA Intake: what visitors can pick",
      asks: ["rename a chat topic", "hide a topic from the chat", "untick show on a topic", "where do the chat topics come from", "something else option in the chat", "all services button in the chat", "see button under a topic", "my chat has no topics yet", "why is pricing or contact not a topic", "a website you do not host has no topics", "what happens when a visitor types instead of picking", "visitors pick a group first"],
      steps: [
        "The topics are the products and services found on your website, read every time you publish it in Website Studio: your menu's Services or Products list, grouped the way your menu groups them, or the services on your Services or Products page. About, Pricing, Blog, Contact and legal pages are never topics.",
        "Each shows its answer in your own words, for example Yes, your business offers Web Design, and then a See button that opens the service's page.",
        "With two or more groups, visitors pick a group first (for example Digital Presence), then a service in it; All services goes back to the groups.",
        "To rename a topic, type the new name in its box. To hide one, untick Show.",
        "Something else is always last: a visitor who picks it is asked to type what they need.",
        "A visitor who types instead is matched to a topic by its words. A message that matches none gets your wording and button, and lands in your inbox as a lead.",
        "No topics yet? Publish your website in Website Studio. A website we do not host has no topics: visitors type what they need and get your wording and button.",
      ],
    },
    {
      heading: "Preview and save",
      asks: ["live preview of the chat", "closed or open preview", "try the chat as a visitor before saving", "when does my website show the chat changes", "cancel puts the chat card back", "save my chat settings"],
      steps: [
        "The Live preview on the right is drawn by the same code your website loads. Pick Closed or Open; press a topic or type a question to see what a visitor gets.",
        "Click Save. Your website shows it on the next page load. Cancel puts the card back to what was saved.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["does a website you host get the bubble by itself", "what happens to my live chat workflow", "what if my ai usage runs out for the chat", "this month usage on the chat card", "does every chat question land in my conversations inbox", "does my website say when chat usage ran out"],
      text: [
        "A website we host in Website Studio gets the bubble on its own when you publish it, while its chat is switched on. Any other website: copy the line under it and paste it into your website just before </body>.",
        "If you have a live chat workflow, it keeps running exactly as you built it. With IDA Basic for websites on, a question typed that the workflow does not take is answered.",
        "IDA Basic for websites uses your AI usage: 1 unit per answer from your website, shown on the card as This month: and the share used. If your usage runs out, your chat goes back to IDA Intake until the 1st or a boost, nothing on your website says so, and you get the usual usage notice.",
        "Every question and answer lands in the lead and in your Conversations inbox.",
      ],
    },
    // 17 Nov 2026 (question bank from the screens): the Website chat card on SparkLeadSourcesPage.tsx.
    {
      heading: "Steps: turn the website chat on or off, add a website, or remove it",
      asks: ["how do I turn off the chat on my website", "how do I add the chat bubble to my site", "how do I remove the chat widget", "the bubble is on or the bubble is off", "on switch on a website's chat row", "+ add a website we do not host", "add it button for the chat", "copy the one line and paste it before the closing body tag", "what does we host this mean", "chat look and replies link", "hide chat settings", "are my past chats kept if i remove the bubble", "put the chat on a site you do not host", "switch the bubble off on one website"],
      steps: [
        "Open CRM & Marketing → Leads → Lead sources and find Website chat, under Inbound: your own website.",
        "Each website has its own row that reads The bubble is on or The bubble is off. Tick or untick the On switch on the row: the bubble appears, or stops appearing, on the next page load.",
        "A website we host (marked We host this) needs nothing pasted.",
        "For any other website, click + Add a website we do not host. Under Add a website, type what you call it (for example Main website) and its address, and click Add it. Then copy the one line shown and paste it into your website just before the closing body tag.",
        "Remove, on a website we do not host, stops the bubble showing there, after asking. The conversations you already had are kept.",
        "Chat look and replies on a row opens that website's settings (name, color, greeting, replies); Hide chat settings closes them. On a computer the first website's settings start open; on a phone every website's start closed, so tap Chat look and replies.",
        "Chats are answered from CRM & Marketing → Outreach → Conversations, and each one is also a lead in CRM & Marketing → Leads → Lead Inbox.",
      ],
    },
  ],
};
