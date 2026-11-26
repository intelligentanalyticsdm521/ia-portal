/**
 * design/offeredSwitch.ts — the switch for the offer file's widgets built on
 * 26 Nov 2026 (design/widgets/offered.ts: Off-canvas, Posts carousel, Product
 * cards, Product line items, Custom field, Login; and a Carousel's "Each slide
 * holds: Widgets").
 *
 * A new feature waits for Brandon's yes (TWO_WEEK_QUEUE_2026-11-22 rules), so
 * the TILES are OFF on a production build unless VITE_STUDIO_OFFERED_WIDGETS=on
 * is set (.env.production says off), and ON in DEV (the vite dev server) and in
 * the node test runner, which has no import.meta.env. The switch only decides
 * what the left panel offers: the registry and the compilers always know the
 * widgets, so a page that already holds one keeps drawing and publishing.
 */
/** Pure: the switch from a settings bag (testable under node). */
export function offeredWidgetsFlag(env: Record<string, unknown> | undefined | null): boolean {
  const v = String(env?.VITE_STUDIO_OFFERED_WIDGETS ?? "").trim().toLowerCase();
  if (["on", "true", "1", "yes"].includes(v)) return true;
  if (["off", "false", "0", "no"].includes(v)) return false;
  return env?.PROD !== true;
}

const viteEnv = ((import.meta as unknown as { env?: Record<string, unknown> }).env) || {};
export const STUDIO_OFFERED_WIDGETS: boolean = offeredWidgetsFlag(viteEnv);

/** The tiles the switch holds back. */
export const OFFERED_TILE_TYPES: ReadonlySet<string> = new Set(["off-canvas", "posts-carousel", "product-cards", "product-line-items", "custom-field", "login"]);
