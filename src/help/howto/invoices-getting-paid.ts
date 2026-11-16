import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "invoices-getting-paid",
  group: "oliver",
  title: "Send an invoice and get paid",
  short: "Invoices and getting paid",
  answer:
    "Invoices bill your customers, and Stripe takes their card payment and pays it out to your bank. Invoices live in {path}. That page lists every invoice with what is paid, outstanding and overdue, and is where you create and send one.",
  learn: "To learn how to invoice and get paid:",
  path: ["Invoicing & Administration", "Billing", "Invoices"],
  open: { label: "Open Invoices", route: "/app/services/oliver_invoices" },
  tour: ["oliver.oliver_invoices", "oliver.oliver_payments", "settings.oliver_settings", "settings.settings_plan_pricing"],
  selfGuided: ["oliver.oliver_invoices"],
  asks: [
    "how do I send an invoice",
    "how do I get paid",
    "how do I take card payments",
    "how do I send a payment link",
    "how do I connect stripe",
    "how do I get paid out to my bank",
    "how do I set up payouts",
    "invoice a customer",
    "mark an invoice paid",
    "who owes me money",
    "record a check payment",
    "when does my money reach my bank",
  ],
  minutes: 6,
  updated: "2026-11-16",
  sections: [
    {
      heading: "How getting paid works",
      text: [
        "OLIVER sends invoices and collects payments through Stripe. Your customer pays by card from the invoice's pay link, the money goes into your Stripe account, and Stripe pays it out to your bank on your payout schedule. Nothing passes through us.",
        "Three steps move real money: connecting Stripe (your bank details go to Stripe), charging a card, and refunds. This How To explains those buttons; the Tour and Self Guided stop before them.",
      ],
    },
    {
      heading: "Connect Stripe (once)",
      steps: [
        "Open Settings (the gear) → OLIVER → Business Setup.",
        "Under Payments: Stripe Connect, click Connect Stripe. (The OLIVER Dashboard's Set up payments to start invoicing card does the same: Set one up for me, or I already have a Stripe account.)",
        "Stripe's own pages ask for your business name, EIN, bank account and an ID photo. That part is between you and Stripe.",
        "Back on Business Setup, Refresh status shows Charges and Payouts enabled. If it says Continue setup, Stripe needs something more.",
      ],
    },
    {
      heading: "Create and send an invoice",
      steps: [
        "Open Invoicing & Administration → Billing → Invoices and click + Create invoice.",
        "Keep Bill a customer and find the customer, or click From a completed job and pick the job.",
        "Set the Due date (optional) and add lines from Add from your service catalog (optional), or type a Description, Qty and Unit price.",
        "Add an Invoice discount or Sales tax if you need them.",
        "Click Create invoice (draft). Nothing is sent yet.",
        "Click the draft in the list and click Send invoice. It emails the customer the invoice with a pay link.",
        "From a finished job: open the job on Invoicing & Administration → Jobs → Job Board and click + Create invoice under Quick actions.",
        "A month of finished work at once: click Ready to invoice on Invoices. It makes one invoice per customer.",
      ],
    },
    {
      heading: "Send a payment link or take a card",
      steps: [
        "Open Invoicing & Administration → Customers → Contacts and click the customer.",
        "Click the Invoices tab. Each unpaid invoice has two buttons.",
        "Send Invoice makes a payment link and copies it, so you can paste it into an email or a text. The customer pays by card on Stripe's page.",
        "Charge now charges the card the customer has on file, right away. It moves real money: use it only when the customer has agreed.",
      ],
    },
    {
      heading: "When the money comes in",
      steps: [
        "A card payment marks the invoice Paid by itself and shows on Invoicing & Administration → Billing → Payments.",
        "Paid by check, cash or wire? Open the invoice and click Mark as paid, or on Payments click + Record payment and pick the invoice, the amount, the Method and the Date received.",
        "Open a payment on Payments to see its details. Issue refund, and Refund on a paid invoice, send money back to the customer: real money, so only when you mean it.",
      ],
    },
    {
      heading: "Payouts to your bank",
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing and find Payments & payouts.",
        "When you get paid shows your payout schedule. Click Daily, Weekly or Monthly to change it. If it says Your money isn't being sent to your bank, you are on a manual schedule: most businesses want Daily.",
        "Bank account: Update bank information opens Stripe's form for the account your payouts land in. If you connected your own Stripe account, Open your Stripe dashboard is where you change it.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Overdue on Invoices is money past its due date: chase that first. Invoice within 48 hours of finishing the work.",
        "The fees are on the Fees page, linked from See the full breakdown in Payments & payouts.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: invoices and payments",
      steps: [
        "A customer says they never got the invoice: open Invoicing & Administration → Billing → Invoices, open the invoice and check the customer's email address, then send it again. Ask them to look in their spam folder.",
        "The customer can't pay by card: your payments must be connected first. Follow Connect Stripe (once) above; until it is done, invoices go out without a way to pay by card.",
        "Money was paid but the invoice still shows Sent: payments by card mark the invoice paid by themselves. A check or cash payment does not, so open the invoice and press Mark paid.",
        "Payouts to your bank are on Invoicing & Administration → Billing → Payments. A first payout can take a few days while the payment company checks your details.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
