/**
 * planCardHash.ts - which Plan & Pricing card an address's #plan-<product> opens at, PURE.
 *
 * D-PLAN-HASH-FORGE-HESTIA (found 19 Nov 2026 while scoping FORGE Plan & Pricing): the page accepted
 * #plan-forge_hestia, but the card's id is plan-forge (TenantSettings PLAN_HUB_PRODUCTS key "forge"),
 * so that link never scrolled. HESTIA is sold on the FORGE card, so #plan-forge_hestia opens there.
 */
const CARD_OF: Record<string, string> = {
  oliver: 'plan-oliver', arion: 'plan-arion', spark: 'plan-spark', stella: 'plan-stella',
  forge: 'plan-forge', forge_hestia: 'plan-forge', argus: 'plan-argus',
};

/** The card element id for "#plan-<product>", or null when the address names no card. */
export function planCardIdFromHash(hash: string | null | undefined): string | null {
  const m = /^#?plan-([a-z_]+)$/.exec(String(hash ?? ''));
  return m ? CARD_OF[m[1]] ?? null : null;
}
