// usePlanPrices - a product's plan prices a month, for the plan limit way-up buttons (3.9, 16 Nov 2026).
//
// Read from the IDA sign-up catalog (oliver-api GET /signup/catalog, the Stripe prices sign-up charges
// and getida.ai shows), once per product per page load, shared by every box and banner. Nothing
// here types a price: an answer that cannot be read leaves the buttons without one.
import { useEffect, useState } from "react";
import { fetchSignupCatalog, type SignupCatalog, type SignupProductU } from "../lib/signupCheckout";
import type { LimitProduct, PlanPrices } from "../lib/planLimit";

const cache = new Map<LimitProduct, Promise<PlanPrices | null>>();

/** The catalog answer as the way-up buttons read it. PURE. */
export function pricesFromCatalog(cat: SignupCatalog | null | undefined): PlanPrices | null {
  if (!cat) return null;
  const monthly = (x: { monthly_usd?: number | null; pricing?: { monthly_usd: number | null } | null }) =>
    (typeof x.pricing?.monthly_usd === "number" ? x.pricing.monthly_usd : typeof x.monthly_usd === "number" ? x.monthly_usd : null);
  const out: PlanPrices = {};
  if (Array.isArray(cat.plans)) {
    out.plans = {};
    for (const p of cat.plans) {
      const usd = p.free ? 0 : monthly(p);
      if (usd != null) out.plans[String(p.key).toLowerCase()] = usd;
    }
  }
  if (Array.isArray(cat.volumes)) {
    out.volumes = cat.volumes.map((v) => ({
      key: String(v.volume || v.key || ""),
      contacts: typeof v.contacts === "number" ? v.contacts : null,
      emails: typeof v.emails === "number" ? v.emails : null,
      usd: monthly(v),
    }));
  }
  return out;
}

export function usePlanPrices(product: LimitProduct | null): PlanPrices | null {
  const [prices, setPrices] = useState<PlanPrices | null>(null);
  useEffect(() => {
    if (!product) return;
    let live = true;
    let p = cache.get(product);
    if (!p) {
      // oliver-api serves ARION's plans on the same route (routes/signup.js, since 20 Jun 2026).
      p = fetchSignupCatalog(product as SignupProductU, "monthly").then(pricesFromCatalog).catch(() => null);
      cache.set(product, p);
    }
    p.then((v) => { if (live) setPrices(v); });
    return () => { live = false; };
  }, [product]);
  return prices;
}
