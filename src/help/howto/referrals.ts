import type { HelpTopic } from "./types";

// Words read 16 Nov 2026 from src/pages/spark/SparkReferralsTabs.tsx, src/components/spark/
// ContactReferralLink.tsx and src/lib/referrals.ts (PLAN_IDA_WORK 6.4;
// walks/MOCKUP_SPARK_REFERRALS_2026-11-10.html, built as drawn with its Recommended answers)
// and LUMEN lib/referrals.js + routes/referrals.js (how a referral counts, links, partners).
// The new page is behind LUMEN's SPARK_REFERRAL_LINKS_ENABLED (off by default): until it is
// on, Referrals is the page it was and the Tour stops say so.
export const TOPIC: HelpTopic = {
  id: "referrals",
  group: "spark",
  title: "Run a referral program with customers and partners",
  short: "Referrals",
  answer:
    "Referrals turns happy customers and partners into introductions. It lives in {path}: Referrals lists every friend sent your way and where each stands, Partners holds the accountants, suppliers and others who send you work, and Programs sets the form the link opens and the thank-you. Each customer's own link is in their contact window.",
  learn: "To learn how to set it up and keep it going:",
  path: ["CRM & Marketing", "Customer Success", "Referrals"],
  open: { label: "Open Referrals", route: "/app/services/spark_referrals" },
  tour: ["spark.spark_referrals", "spark.spark_contacts"],
  selfGuided: ["spark.spark_referrals"],
  asks: [
    "referral program",
    "set up referrals",
    "referral link",
    "how do customers refer friends",
    "referral partners",
    "add an accountant who sends me work",
    "thank a customer for a referral",
    "mark a referral rewarded",
    "who referred this customer",
  ],
  minutes: 5,
  updated: "2026-11-16",
  sections: [
    {
      heading: "How it works",
      asks: [
        "when does a referral count",
        "does a referral reward get paid automatically",
        "how does a friend show as referred",
        "what does i mark it mean on a program",
        "mark qualified",
        "do you pay out referral rewards for me",
        "word of mouth program how does it work",
        "what happens when a friend fills in the form",
      ],
      text: [
        "A customer or a partner shares their own link. The link opens your SPARK form; when a friend fills it in, the friend shows on Referrals as referred by them.",
        "The referral counts when the friend becomes a customer: their lifecycle status turns to a customer, or their first OLIVER invoice is paid, whichever comes first. If the program says I mark it, you count it with Mark qualified.",
        "Then you thank the customer or partner your way (a gift card, a discount, cash) and record it with Mark rewarded. Nothing is paid out by itself.",
      ],
    },
    {
      heading: "Steps: set up your program",
      asks: [
        "new program button",
        "start a refer a friend program",
        "pick the form the referral link opens",
        "write the thank-you a customer gets",
        "give the friend a welcome offer",
        "choose when a referral counts",
        "turn a referral program off untick active",
        "change my referral program later",
        "programs tab",
        "create program",
      ],
      steps: [
        "Open CRM & Marketing → Customer Success → Referrals.",
        "Click New program. Give it a name, pick the form the link opens, write the thank-you for your customer (for example: a gift card), a welcome for the friend if you give one, and when a referral counts. Click Create program.",
        "On the Programs tab you can change any of it later, or untick Active; click Save.",
      ],
    },
    {
      heading: "Steps: share a customer's link",
      open: { label: "Open Contacts", route: "/app/services/spark_contacts" },
      asks: [
        "where is a customer's referral link",
        "copy a customer's own referral link",
        "text it or email it",
        "send a customer their link to pass to friends",
        "referral link tag in a journey email",
        "put each person's own referral link in an email",
        "give a happy customer something to share",
      ],
      steps: [
        "Open CRM & Marketing → CRM → Contacts and click a customer.",
        "Under Referral link, click Copy, or Text it or Email it to open your own texting or email app with a short message and the link filled in.",
        "In a journey email, the {{referral link}} tag puts each person's own link in the email for you.",
      ],
    },
    {
      heading: "Steps: add a partner",
      asks: [
        "add partner button",
        "partners tab",
        "add a realtor or supplier who sends me work",
        "what kinds of partner can i pick",
        "copy link for a partner",
        "how many referrals did a partner send",
        "how many of a partner's referrals became customers",
        "record the thank-you i agreed with a partner",
        "a contractor refers jobs to me",
      ],
      steps: [
        "Open CRM & Marketing → Customer Success → Referrals and click the Partners tab.",
        "Click Add partner: their name, the kind (Accountant, Supplier, Contractor, Realtor, Insurance, Other), how to reach them and the thank-you you agreed. Click Add partner.",
        "Click Copy link on their row and send it to them. Their referrals and how many became customers show on the row.",
      ],
    },
    {
      heading: "Steps: thank people",
      asks: [
        "mark rewarded button",
        "thank-yous to give",
        "record the gift card i sent for a referral",
        "what does qualified mean on a referral",
        "decline a referral",
        "back to pending",
        "which referrals am i still owing a reward for",
        "take a referral out of the count",
        "write what i gave as a reward",
      ],
      steps: [
        "On the Referrals tab, Thank-yous to give is how many referrals counted and are waiting for your thank-you.",
        "On a row that says Qualified: give the thank-you, click Mark rewarded, write what you gave (for example: a gift card, mailed 10 Nov) and click Save. It shows on the referral.",
        "Decline takes a referral out of the count; Back to pending puts a declined one back.",
      ],
    },
    {
      heading: "Good to know",
      asks: [
        "log a referral i heard about another way",
        "log a referral button",
        "top referrers",
        "who sent me the most people",
        "can someone refer themselves",
        "can a person be referred twice",
        "does a referral link work on another form",
        "someone told me on the phone who sent them",
      ],
      text: [
        "Log a referral, at the top, records one you heard about another way: pick the program and type the customer's contact number.",
        "Top referrers lists the customers who sent you the most people.",
        "A person can be referred once; nobody can refer themselves; a link only works on your own form.",
      ],
    },
  ],
};
