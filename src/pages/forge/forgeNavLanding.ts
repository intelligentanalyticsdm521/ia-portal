/**
 * forgeNavLanding.ts - where a FORGE software's menu section header goes when pressed.
 *
 * D-HESTIA-SECTION-LANDS-ON-LOCKED (HESTIA job walk, 20 Nov 2026): a section's landing route is its
 * first screen (SubNav builds it from forgeSoftware.ts), so Programs opened Intake and Contacts opened
 * People even when the plan locked that row (the lock card, every time MS Moments pressed Programs on
 * HESTIA Standard) or the row was not in the menu at all (Premium with Intake switched off). The header
 * now opens the first row the business can use; when every row is locked it keeps the first page, whose
 * lock card is the way to the plans.
 *
 * Pure (no React, no import.meta.env) so node --test can run it.
 */
export interface LandingGroup {
  landingRoute?: string;
  items: Array<{ route: string; locked?: boolean }>;
}

export function sectionOpenLanding(group: LandingGroup): string | undefined {
  const landing = group.landingRoute;
  if (!landing) return landing;
  const here = group.items.find((it) => it.route === landing);
  if (here && !here.locked) return landing;
  const open = group.items.find((it) => !it.locked);
  if (open) return open.route;
  return here ? landing : group.items[0]?.route ?? landing;
}
