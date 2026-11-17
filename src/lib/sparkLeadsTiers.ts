// lib/sparkLeadsTiers.ts - the three Leads packages (Essentials / Growth / Authority) and what
// each one includes. ONE copy, read by Plan & Pricing > SPARK (the Lead Generation add-on cards)
// and the sign-up SPARK step (the Leads cards; Brandon, 12 Nov 2026: "I like the add-ons to be
// like the cards we have currently. None are selected and then they can select a card and then
// it adjusts their price. Then they can see the 3 tiers and what comes with them.").
// Moved here from pages/spark/SparkUsagePage.tsx unchanged except: no vendor names and no em
// dashes on screen (Brandon's rules). Prices on the sign-up step come from the live catalog;
// these amounts are the fallback and the Plan & Pricing page's figures.
// PURE (test/spark-plans-picker.test.mjs).
import { BRAND } from "../config/brand";
import { leadsIncludesLine } from "./sendingDomain";

export type LeadGenKey = "essentials" | "growth" | "authority";

export interface LeadGenTier {
  key: LeadGenKey;
  name: string;
  price: number;
  badge?: string;
  leadsIncluded: number;
  overage: number;
  cap: number;
  highlight?: boolean;
  features: { section: "Lead Generation" | "SPARK Enhancements"; items: string[] }[];
}

export const LEAD_GEN_TIERS: LeadGenTier[] = [
  {
    key: "essentials", name: "Leads Essentials", price: 49.99, leadsIncluded: 50, overage: 1.25, cap: 75,
    features: [
      {
        section: "Lead Generation", items: [
          "1 search profile (category + location)",
          "Search across the major business directories",
          "Contact enrichment",
          `${BRAND.platformName} custom scoring model`,
          "Auto-injected to SPARK CRM with tags",
          "Lead inbox: accept / reject / assign",
          "Basic funnel tracking",
          leadsIncludesLine(1),
        ],
      },
      {
        section: "SPARK Enhancements", items: [
          "Full contact database scoring: your entire CRM scored on enrollment",
          "2 pre-built follow-up sequences (email + SMS)",
          "Lead source attribution dashboard",
        ],
      },
    ],
  },
  {
    key: "growth", name: "Leads Growth", price: 99.99, leadsIncluded: 100, overage: 1.15, cap: 100,
    badge: "Most Popular", highlight: true,
    features: [
      {
        section: "Lead Generation", items: [
          "3 search profiles, multi-category targeting",
          "Enhanced enrichment: job title, profile, phone",
          "Hot / Warm / Cold confidence tiers",
          "Territory routing + suppression list",
          "Monthly lead performance digest",
          leadsIncludesLine(2),
        ],
      },
      {
        section: "SPARK Enhancements", items: [
          "AI-powered outreach sequence builder",
          "Behavioral lead scoring: evolves on opens, clicks, replies",
          "Advanced A/B testing for sequences",
          "Ad audience sync: auto-push to your ad accounts",
        ],
      },
    ],
  },
  {
    key: "authority", name: "Leads Authority", price: 149.99, leadsIncluded: 150, overage: 1.00, cap: 150,
    features: [
      {
        section: "Lead Generation", items: [
          "Unlimited search profiles",
          "Full contact enrichment depth",
          "Custom scoring model tuning, quarterly",
          "Competitor domain monitoring: 3 domains/mo",
          "Quarterly strategy session (30 min)",
          leadsIncludesLine(3),
        ],
      },
      {
        section: "SPARK Enhancements", items: [
          "Sales Pipeline via OLIVER Workflows",
          "Call campaign builder: AI scripts + auto follow-up",
          "Revenue attribution dashboard",
          "STELLA audience intelligence",
          "API + webhook sync",
        ],
      },
    ],
  },
];

export const LEAD_GEN_KEYS: LeadGenKey[] = LEAD_GEN_TIERS.map((t) => t.key);
