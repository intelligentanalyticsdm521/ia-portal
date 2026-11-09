/**
 * useSalesFeature — is one Sales feature open for this business?
 * Property Maps (the Measure buttons and the document builder's Property Maps
 * widget; SPARK Pro and up since 6 Nov 2026) and smart pricing (OLIVER Pro).
 * Brandon retired the SPARK Sales add-on on 3 Nov 2026; the plan each needs is
 * the catalog's.
 *
 * Reads the catalog answer platform-api gives (features[key] on
 * /me/entitlements, the same entry the API refuses on). A decided
 * allowed:false is "locked" with the catalog's `needs`; undecided opens
 * (features open, spending shut: the API's meter refuses any paid pull).
 */
import { useLocation } from "react-router-dom";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featureContext } from "../navVisibility";
import { propertyMapsNeeds } from "../../lib/propertyMeasure/propertyMaps";

export const PROPERTY_MEASURE_KEY = "spark_sales_property_measure";
export const SMART_PRICING_KEY = "spark_sales_smart_pricing";

export function useSalesFeature(key: string): { locked: boolean; needs: string; ready: boolean } {
  const { pathname } = useLocation();
  const { payload, ready } = useProductAccess(pathname);
  const entry = featureContext(payload).features?.[key] ?? null;
  return {
    locked: !!entry && entry.allowed === false,
    needs: key === PROPERTY_MEASURE_KEY
      ? propertyMapsNeeds(entry?.needs)
      : (entry?.needs && String(entry.needs).trim()) || (key === SMART_PRICING_KEY ? "OLIVER Pro" : "a Pro plan"),
    ready,
  };
}
