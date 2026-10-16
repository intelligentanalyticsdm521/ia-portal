// Our link strength: the one authority figure the SEO pages show (scope
// SCOPE_SEO_TOOLS_WITHOUT_SERANKING_2026-10-09.md section 5.6; the name is
// Brandon's decision of 11 Oct 2026). It comes from the link checks
// (competitor.linkStrength, 0 to 100); until they run it is a dash. The old
// rank tracker's authority score (the domainTrust field) is never shown.

/** Our link strength for a site, or null (a dash) until the link checks fill it. Never a vendor's score. */
export const linkStrengthOf = (c: any): number | null => (typeof c?.linkStrength === 'number' ? c.linkStrength : null);

export const LINK_STRENGTH_LABEL = 'Link strength (ours)';

export const LINK_STRENGTH_PENDING = 'Our link strength comes with the link checks; until then it shows a dash.';
