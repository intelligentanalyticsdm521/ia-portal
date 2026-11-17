// managerNames - THE ONE TABLE of IDA's managers' names and their plan pages' titles in the Portal (Brandon,
// 17 Nov 2026). Every screen, menu row, How To, Tour and Self Guided step that names a manager or its plan page
// reads it (src/lib/managers.ts, team.ts, agentNav.ts, config/serviceCatalog.ts, components/SubNav.tsx,
// help/howto/manage-*.ts, journeys/content/*Pages.ts). platform-api lib/team/managers.js MANAGER_NAMES, LUMEN
// src/lib/managerNames.js and oliver-api / arion-api lib/team/roles.js MANAGER_NAMES carry the same table. A rename
// is one line here; then rebuild the help index (scripts/gen-help-index.mjs) and the IDA Basic intent model
// (scripts/train-ida-basic.mjs), and run the IDA Basic checker (test/ida-basic-checker.test.mjs).
//   ARION  Digital Brand Manager / Digital Brand Strategy
//   SPARK  Growth Manager / Growth Strategy (not Growth Analyst, not Growth Strategist)
//   OLIVER Operations Manager / Operations Strategy, STELLA Finance Manager / Financial Strategy (all four final, 17 Nov)
//
// PURE: no React (tests import it directly).

export type ManagerNameKind = "arion" | "spark" | "oliver" | "stella";

export const MANAGER_NAMES: Readonly<Record<ManagerNameKind, Readonly<{ name: string; plan: string }>>> = Object.freeze({
  arion: Object.freeze({ name: "Digital Brand Manager", plan: "Digital Brand Strategy" }),
  spark: Object.freeze({ name: "Growth Manager", plan: "Growth Strategy" }),
  oliver: Object.freeze({ name: "Operations Manager", plan: "Operations Strategy" }),
  stella: Object.freeze({ name: "Finance Manager", plan: "Financial Strategy" }),
});

/** The gate in words (17 Nov 2026: the managers are IDA Ultra only; platform-api decides it by the IDA level). */
export const MANAGER_GATE = "IDA Ultra";
export const MANAGER_GATE_WORDS = "a Business plan, or the IDA Ultra upgrade";
