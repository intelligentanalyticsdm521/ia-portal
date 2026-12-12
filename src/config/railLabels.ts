// railLabels.ts - the left rail's words for the two entries the IDA / agents / ARGUS / FORGE line
// changed (Brandon, 11 Nov 2026, approved Settings > IDA, walks/MOCKUP_IDA_SETTINGS_2026-11-11.html).
//
//   ARGUS  "Agents & Automations" -> "Automations": the agents' setup moved to Settings > IDA;
//          ARGUS keeps Workflows, Automations, Connections (webhooks and outside apps) and Insights.
//          12 Dec 2026 (Brandon): "Automations should be re-labeled Automations & Integrations."
//          Only the rail entry is renamed; the Automations PAGE inside it (argus_automations) keeps its name.
//   FORGE  "Integrations & Software" -> "Custom Software": integrations and webhooks moved to ARGUS;
//          FORGE is the custom software built for a business (HESTIA first). One constant, so the
//          name is easy to change.
// PURE: no React, so tests import it directly.
export const ARGUS_RAIL_LABEL = "Automations & Integrations";
export const FORGE_RAIL_LABEL = "Custom Software";
