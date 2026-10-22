/**
 * useSalesFeature — is one SPARK Sales feature open for this business?
 * (Measure the property / smart pricing, SPARK Sales Authority; 22 Oct 2026.)
 *
 * Reads the catalog answer platform-api gives (features[key] on
 * /me/entitlements, the same entry the API refuses on). A decided
 * allowed:false is "locked" with the catalog's `needs`; undecided opens
 * (features open, spending shut: the API's meter refuses any paid pull).
 */
import { useLocation } from "react-router-dom";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featureContext } from "../navVisibility";

export const PROPERTY_MEASURE_KEY = "spark_sales_property_measure";
export const SMART_PRICING_KEY = "spark_sales_smart_pricing";

export function useSalesFeature(key: string): { locked: boolean; needs: string; ready: boolean } {
  const { pathname } = useLocation();
  const { payload, ready } = useProductAccess(pathname);
  const entry = featureContext(payload).features?.[key] ?? null;
  return {
    locked: !!entry && entry.allowed === false,
    needs: (entry?.needs && String(entry.needs).trim()) || "SPARK Sales Authority",
    ready,
  };
}
