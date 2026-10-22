/**
 * design/shopContext.ts — which shop the Shop widgets sell from, when a widget
 * does not name one itself (SCOPE_ARION_REDESIGN step 6).
 *
 * The shop is OLIVER's (oliver-api /public/shop/:key): products, prices,
 * variants and stock live in OLIVER's one catalog, and every purchase goes
 * through OLIVER Payments. ARION > Website > Shop sets this when it loads the
 * business's shop, so a Shop widget dropped into the Design Builder sells from
 * the business's own shop without anyone typing a key. A widget's own "Shop"
 * slot wins over this.
 *
 * PURE: a plain module value, no React, no DOM.
 */
export interface ShopProductSnapshot {
  id: string;
  name: string;
  description?: string;
  image?: string | null;
  slug?: string | null;
  category?: string | null;
  kind?: string;
  variants: { price_id: string; label?: string | null; options?: Record<string, string>; price_cents: number; currency: string; in_stock: boolean }[];
}

export interface ShopContext {
  /** The public shop key ("shp_…"), from oliver-api GET /shop/status. */
  shopKey: string | null;
  /** oliver-api's public address, e.g. "https://api.example.com". */
  apiBase: string | null;
  /** The business name, for the donate button's "100% goes to …". */
  orgName?: string | null;
  /** The shop's products when known, so a published page shows them before its script runs. */
  products?: ShopProductSnapshot[] | null;
}

let current: ShopContext = { shopKey: null, apiBase: null, orgName: null, products: null };

export function setShopContext(next: Partial<ShopContext>): void {
  current = { ...current, ...next };
}

export function getShopContext(): ShopContext {
  return current;
}

/** Tests only. */
export function resetShopContext(): void {
  current = { shopKey: null, apiBase: null, orgName: null, products: null };
}
