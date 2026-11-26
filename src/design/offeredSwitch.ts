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
export const OFFERED_TILE_TYPES: ReadonlySet<string> = new Set([
  "off-canvas", "posts-carousel", "product-cards", "product-line-items", "custom-field", "login",
  // Ported from the older WordPress-page builder (Gate D, 26 Nov 2026; design/widgets/ported.ts).
  "book-now", "oliver-invoice", "pay-button", "text-path", "table-of-contents", "facebook-embed", "facebook-page", "hotspot", "sitemap", "author-box", "post-navigation", "price-list", "email-posts",
]);

/**
 * Widgets that were ALREADY offered somewhere and are newly offered in one more place by the same port
 * (Posts on a landing page; Icon, Icon box, Price table and Raw HTML in an email). The switch holds only
 * the new place: keyed by the studio ("landing") or by the engine mode ("email": Email Studio and
 * Newsletter Studio), so a website keeps every tile it had.
 */
export const OFFERED_TILES_IN: Readonly<Record<string, ReadonlySet<string>>> = {
  landing: new Set(["posts"]),
  email: new Set(["icon", "icon-box", "price-table", "html"]),
};

/** Does the switch hold this tile here? `studio` is the studio's id ("" for a builder opened without one), `mode` its engine mode. */
export function tileHeld(type: string, studio: string, mode: string): boolean {
  return OFFERED_TILE_TYPES.has(type) || OFFERED_TILES_IN[studio]?.has(type) === true || OFFERED_TILES_IN[mode]?.has(type) === true;
}
