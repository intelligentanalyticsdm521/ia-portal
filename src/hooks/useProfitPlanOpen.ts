// useProfitPlanOpen - is IDA Ultra's Profit Analyst open for this business? (approved 17 Nov 2026,
// MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, question 7). Margins and Service profitability show
// "See the full picture in Profit plan" only for an Ultra business: GET /profit-plan answers
// enabled true and locked false. Asked once per page; behind VITE_IDA_MANAGERS like the managers' Home
// lines; any failed read (no STELLA, the server's switch off) is "no link".
import { useEffect, useState } from "react";
import { useStellaApi } from "./useStellaApi";
import { IDA_MANAGERS_ENABLED } from "../config/featureFlags";
import { isUltraOpen, type ProfitPayload } from "../lib/profitPlan";

export function useProfitPlanOpen(): boolean {
  const { get, ready } = useStellaApi();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!IDA_MANAGERS_ENABLED || !ready) return;
    let gone = false;
    get<ProfitPayload>("/profit-plan")
      .then((r) => { if (!gone) setOpen(isUltraOpen(r)); })
      .catch(() => { if (!gone) setOpen(false); });
    return () => { gone = true; };
  }, [get, ready]);
  return open;
}
