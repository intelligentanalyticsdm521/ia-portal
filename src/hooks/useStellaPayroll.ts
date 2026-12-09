// useStellaPayroll - is STELLA Payroll added for this business? One read of GET /ledger/payroll/stella
// per business per page load, shared by the menu (the three new Payroll rows show only once it is
// added: mockup decision 3, 7 Dec 2026) and the pages. A page that changes it calls
// stellaPayrollChanged() so the menu reads it again.
import { useEffect, useState } from "react";
import { useStellaApi } from "./useStellaApi";
import type { PayrollOverviewData } from "../lib/stellaPayroll";
import { payrollReviewShown } from "../lib/stellaPayrollPlans";

const CACHE = new Map<string, PayrollOverviewData | null>();
const ASKING = new Map<string, Promise<PayrollOverviewData | null>>();
export const STELLA_PAYROLL_CHANGED = "stella-payroll-changed";

/** After add / setup changes: forget the answer and tell every reader. */
export function stellaPayrollChanged(): void {
  CACHE.clear();
  ASKING.clear();
  if (typeof window !== "undefined") window.dispatchEvent(new Event(STELLA_PAYROLL_CHANGED));
}

/** The overview for a business; null while it is read or when it cannot be (the menu then shows no new rows). */
export function useStellaPayroll(businessId: string | null, enabled = true): PayrollOverviewData | null {
  const { get, ready } = useStellaApi();
  const key = businessId || "";
  const [data, setData] = useState<PayrollOverviewData | null>(() => CACHE.get(key) ?? null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick((t) => t + 1);
    window.addEventListener(STELLA_PAYROLL_CHANGED, on);
    return () => window.removeEventListener(STELLA_PAYROLL_CHANGED, on);
  }, []);
  useEffect(() => {
    if (!enabled || !businessId || !ready) return;
    if (CACHE.has(key)) { setData(CACHE.get(key) ?? null); return; }
    let gone = false;
    let asking = ASKING.get(key);
    if (!asking) {
      asking = get<PayrollOverviewData>("/ledger/payroll/stella").catch(() => null).then((d) => { CACHE.set(key, d); ASKING.delete(key); return d; });
      ASKING.set(key, asking);
    }
    void asking.then((d) => { if (!gone) setData(d); });
    return () => { gone = true; };
  }, [enabled, businessId, key, ready, get, tick]);
  return data;
}

/** The menu's question: show Run payroll, People and Taxes & forms? PURE. */
export const payrollRowsShown = (d: PayrollOverviewData | null) => !!d?.addon;
/** The menu's question for Payroll setup: added, and setup not finished (the row goes once every setup step is done). PURE. */
export const payrollSetupRowShown = (d: PayrollOverviewData | null) => !!d?.addon && d.setup?.all_done === false;
/** The menu's question for the top-level Bring in your old payroll row (payroll r17): Authority, and the old payroll not saved yet. PURE. */
export const payrollBringInTopShown = (d: PayrollOverviewData | null) => payrollReviewShown(d) && !!d?.addon && !d.addon.switch_saved;
/** The menu's question for Payroll review: only a business whose plan is Authority (decision 7, 7 Dec 2026). PURE. */
export const payrollReviewRowShown = (d: PayrollOverviewData | null) => payrollReviewShown(d);
