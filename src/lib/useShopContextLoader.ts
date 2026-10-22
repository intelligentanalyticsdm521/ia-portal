/**
 * useShopContextLoader — tells the Design Builder's Shop widgets which shop
 * they sell from (design/shopContext.ts), wherever the builder is opened.
 *
 * Asks OLIVER for the business's shop (GET /shop/status, which a business
 * without OLIVER is refused, and then nothing is set) and the products the
 * website will show (the same public read the published page makes), so the
 * builder's preview draws the real products and a page published from the
 * builder carries them for visitors without JavaScript. Never throws.
 */
import { useEffect, useState } from "react";
import { useOliverApi } from "../hooks/useOliverApi";
import { OLIVER_API_BASE } from "./oliverApi";
import { shopApi } from "./shopApi";
import { setShopContext, type ShopProductSnapshot } from "../design/shopContext";

export async function loadShopContext(api: ReturnType<typeof useOliverApi>, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const status = await shopApi.status(api);
    const key = status.settings.shop_key;
    const apiBase = status.public_base || OLIVER_API_BASE;
    let products: ShopProductSnapshot[] | null = null;
    if (key) {
      try {
        const r = await fetchImpl(`${apiBase}/public/shop/${key}`);
        const j = await r.json();
        if (Array.isArray(j?.data?.products)) products = j.data.products as ShopProductSnapshot[];
      } catch { /* the widgets still work; they read the shop when the page loads */ }
    }
    setShopContext({ shopKey: key, apiBase, orgName: status.settings.donation_org_name || status.business_name, products });
    return !!key;
  } catch {
    return false;
  }
}

/** → true once the shop is known, so the caller can draw the builder again with it (the preview compiles once per change). */
export function useShopContextLoader(): boolean {
  const api = useOliverApi();
  const [known, setKnown] = useState(false);
  useEffect(() => {
    let alive = true;
    if (api.ready) void loadShopContext(api).then((ok) => { if (alive) setKnown(ok); });
    return () => { alive = false; };
  }, [api]);
  return known;
}
