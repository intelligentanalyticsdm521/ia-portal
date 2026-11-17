// featureLockedContext.ts - true inside FeatureLocked's greyed page (the "Not in your plan" card over it).
//
// D-PHONE-STOP-PLUS-PLAN-LOCK (walk 17 Nov 2026): Media Studio on a phone, for a business whose plan does not
// include it, showed BOTH the phone stop ("Open this on a tablet or computer ... Email me the link") and the
// "Not in your plan ... View plans" card. The plan answer comes first: inside a lock the phone stop stands
// aside (components/mobile/PhoneStop.tsx PhonePageGate), so only the plan lock shows.
import { createContext, useContext } from "react";

export const FeatureLockedContext = createContext(false);

/** True when this part of the page is drawn under FeatureLocked's card. */
export function useInsideFeatureLock(): boolean {
  return useContext(FeatureLockedContext);
}
