// automationKnobs.ts - ARGUS -> Workflows -> Automations: every per-feature
// knob across the products, with a link to each. PURE (no React) so test/
// imports it directly.
//
// Scope 0.1 (Brandon, 13 Oct 2026): "Agents, Workflows, Automations. All the
// workflows can live in ARGUS." ARGUS -> Workflows lists the flows; the
// Automations tab lists the knobs: a setting on one feature that makes
// something happen on its own (7 Oct vocabulary: an automation is a knob, a
// flow is steps). Each knob stays where its feature lives; this is the one
// list that points at all of them.
//
// WHERE THE LIST COMES FROM (phase 3, 15 Oct 2026): the brief named a small
// platform-api route, GET /me/flows/automations, that each product registers
// its knobs on. That route does not exist on platform-api yet, so the list is
// built here from the Portal's own feature pages: every row names a page that
// exists in serviceCatalog (or an App route) and the catalog key that gates
// it, so a locked row says what the plan needs. When the route lands, this
// file becomes its normalizer and the rows move to the products.

export type KnobProduct = "spark" | "oliver" | "arion" | "stella" | "argus";

export interface AutomationKnob {
  key: string;
  product: KnobProduct;
  /** What the owner calls it. */
  label: string;
  /** What it makes happen, in one sentence. */
  what: string;
  /** The page where the knob is set. */
  route: string;
  /** The catalog key that gates the page; null = open to every business with the product. */
  feature_key: string | null;
}

export const KNOB_PRODUCTS: Array<{ product: KnobProduct; name: string }> = [
  { product: "spark", name: "SPARK" },
  { product: "oliver", name: "OLIVER" },
  { product: "arion", name: "ARION" },
  { product: "stella", name: "STELLA" },
  { product: "argus", name: "ARGUS" },
];

export const AUTOMATION_KNOBS: AutomationKnob[] = [
  { key: "spark_rules", product: "spark", label: "Lead rules", what: "Scores, routes and tags every new lead the moment it arrives.", route: "/app/services/spark_rules", feature_key: "spark_rules" },
  { key: "spark_lifecycle", product: "spark", label: "Customer lifecycle", what: "Basic, Moderate or Advanced stages, and the rules that move a person from Lead to Customer.", route: "/app/services/spark_customer_lifecycle", feature_key: null },
  { key: "spark_nps_schedules", product: "spark", label: "Survey schedules", what: "Sends your customer survey once, weekly, monthly or quarterly.", route: "/app/services/spark_nps_schedules", feature_key: "spark_nps_schedules" },
  { key: "spark_anomaly_alerts", product: "spark", label: "Alerts", what: "Tells you when bounces, unsubscribes or sign-ups jump.", route: "/app/services/spark_anomaly_alerts", feature_key: "spark_anomaly_alerts" },
  { key: "spark_quiet_hours", product: "spark", label: "Quiet hours", what: "Holds emails and texts until morning.", route: "/app/services/spark_quiet_hours", feature_key: "spark_quiet_hours" },
  { key: "oliver_workflow_settings", product: "oliver", label: "Booking rules", what: "Reschedule and no-show policy, and what happens after a booking.", route: "/app/services/oliver_workflow_settings", feature_key: "oliver_workflow_settings" },
  { key: "oliver_reminders", product: "oliver", label: "Payment reminders", what: "Which invoice reminders went out, with a nudge you can send by hand.", route: "/app/services/oliver_reminders", feature_key: "oliver_reminders" },
  { key: "arion_hosting_backups", product: "arion", label: "Backups", what: "When your website is copied and how long the copies are kept.", route: "/app/services/arion_hosting_backups", feature_key: "arion_hosting_backups" },
  { key: "arion_website_updates", product: "arion", label: "Website updates", what: "WordPress, plugin and theme updates waiting for your website.", route: "/app/services/arion_website_updates", feature_key: "arion_website_updates" },
  { key: "stella_report_scheduled", product: "stella", label: "Scheduled reports", what: "Reports that run and email themselves on a schedule.", route: "/app/services/forge/reports/scheduled", feature_key: "stella_report_scheduled" }, // FORGE > IDA Visual Analytics & Custom Reports since 16 Nov 2026
  // Moved to STELLA Accounting with the Database Manager's retirement (22 Oct 2026).
  { key: "stella_ledger_compliance", product: "stella", label: "Compliance reminders", what: "Renewal and filing reminders, with the days left on each.", route: "/app/services/stella_ledger_accounting?tab=compliance", feature_key: "stella_ledger_compliance" },
  { key: "argus_agent_arion", product: "argus", label: "ARION's roles", what: "Which posts, search fixes and review replies it writes, and whether each asks you first.", route: "/app/services/argus_agent_arion", feature_key: "argus_agent_arion" },
  { key: "argus_agent_spark", product: "argus", label: "SPARK's roles", what: "Which campaigns it writes and sends, and whether each asks you first.", route: "/app/services/argus_agent_spark", feature_key: "argus_agent_spark" },
  { key: "argus_agent_oliver", product: "argus", label: "OLIVER's roles", what: "Which inquiries it answers, which quotes and invoices it follows up, and whether each asks you first.", route: "/app/services/argus_agent_oliver", feature_key: "argus_agent_oliver" },
];

/** The plan answer as far as this list reads it (hooks/useFeatureGate). */
export interface KnobGate {
  locked: (key: string) => boolean;
  needs: (key: string) => string;
}

export interface KnobRow extends AutomationKnob {
  /** "Needs SPARK Business" when the plan does not include the page; null = open. */
  lockWords: string | null;
}

/** The knobs grouped by product in menu order, each row saying what its plan needs when it is locked. Empty groups are left out. */
export function knobGroups(knobs: AutomationKnob[], gate: KnobGate | null): Array<{ product: KnobProduct; name: string; rows: KnobRow[] }> {
  return KNOB_PRODUCTS.map(({ product, name }) => ({
    product,
    name,
    rows: knobs.filter((k) => k.product === product).map((k) => ({
      ...k,
      lockWords: k.feature_key && gate && gate.locked(k.feature_key) ? `Needs ${gate.needs(k.feature_key)}` : null,
    })),
  })).filter((g) => g.rows.length > 0);
}
