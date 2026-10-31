// src/components/propertyMeasure/unitsLine.ts — the condominium line on the county
// facts panel (D-MEASURE-CONDO-UNITS; Brandon, 31 Oct 2026). At a condominium
// building the county's layer has one parcel per unit, each drawn with the
// building's outline; oliver-api counts them into the facts' unit_count and keeps
// the first unit's figures. The panel says so above them. PURE.

/** "This building has N units on the county's records. The figures below are for one unit." or null. */
export function unitsLine(facts: { unit_count?: number | null } | null | undefined): string | null {
  const n = Number(facts?.unit_count);
  if (!Number.isInteger(n) || n < 2) return null;
  return `This building has ${n.toLocaleString("en-US")} units on the county's records. The figures below are for one unit.`;
}
