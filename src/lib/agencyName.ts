// agencyName.ts — the NAME of the agency serving this business, from data.
//
// WHY (Brandon, 12 Nov 2026; defect 13 Nov 2026): "Intelligent Analytics is an
// AGENCY (agency #1), whose name must come from data, not code." The Consultant
// Mode bar, the client's access log, "Your work with ...", the consulting page
// subtitles, the "Book a consultation" links and the ARION "talk to us" cards
// printed "Intelligent Analytics" or "IA" from code, so a client of any other
// agency (and the fictional house agency on UAT) read IA's name.
//
// THE NAME: platform-api GET /consulting/agency (lib/agencyName.js there): the
// agency serving the active business (an agency is its own; an agency's client
// is its provider's; a self-serve business is the house agency's), named by
// the ONE business identity chain. On production the house agency is
// Intelligent Analytics, so production reads Intelligent Analytics, from its
// row. Until the answer arrives, or when it cannot be read, the words say
// "your service provider". Never a hard-coded agency name.
//
// THE WORDS: page text writes the agency as the token {agency} (fillAgency
// below), never as a name, so test/brand-strings-guard.test.mjs can fail any
// "IA" or "Intelligent Analytics" written back into on-screen text.
//
// Read once per business per page load and shared by every caller.

import { useEffect, useState } from "react";
import { useAppState } from "../app/AppState";
import { useAccessToken } from "../auth/useAccessToken";
import { getServingAgency } from "./platformApi";
import { NEUTRAL_AGENCY_WORDS, fillAgency } from "./agencyWords";

export { NEUTRAL_AGENCY_WORDS, AGENCY_TOKEN, agencyOrNeutral, fillAgency } from "./agencyWords";

const cache = new Map<string, Promise<string | null>>();

/** Test seam, and the escape hatch for a business switch in the same tab. */
export function _clearAgencyNameCache() { cache.clear(); }

/** Read the name once per business; null when it cannot be read or is the neutral one. */
export function agencyNameOnce(tenantId: string, read: () => Promise<{ name?: string | null } | null>): Promise<string | null> {
  const key = String(tenantId || "").toLowerCase();
  let p = cache.get(key);
  if (!p) {
    p = read()
      .then((r) => {
        const n = r && typeof r.name === "string" ? r.name.trim() : "";
        return n && n.toLowerCase() !== NEUTRAL_AGENCY_WORDS ? n : null;
      })
      .catch(() => null);
    cache.set(key, p);
  }
  return p;
}

/** The name of the agency serving the active business, or null (not known yet / cannot be read). */
export function useAgencyName(): string | null {
  const { activeTenantId } = useAppState();
  const { getToken, activeAccount } = useAccessToken();
  const tid = activeTenantId || "";
  // Kept WITH the business it was read for (code sweep 1210 S10): after an
  // in-app switch the previous business's agency is never shown.
  const [name, setName] = useState<{ tid: string; value: string | null } | null>(null);
  useEffect(() => {
    if (!tid || !activeAccount) return;
    let alive = true;
    agencyNameOnce(tid, async () => {
      const t = await getToken();
      return getServingAgency({ baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: t.accessToken, tenantId: tid });
    }).then((n) => { if (alive) setName({ tid, value: n }); });
    return () => { alive = false; };
  }, [tid, activeAccount, getToken]);
  return name && name.tid === tid ? name.value : null;
}

/** The text with {agency} filled for the active business (see fillAgency). */
export function useAgencyWords(text: string): string {
  return fillAgency(text, useAgencyName());
}
