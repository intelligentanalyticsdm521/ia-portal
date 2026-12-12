// idaBasic/ownedLines.ts - which product lines the business has, as IDA Basic ranks its How To sections
// (D-IDA-BASIC-MERGE-CONTACTS-HESTIA, 20 Nov 2026). Bluebird Dental (no HESTIA) asked "how do I merge two duplicate
// contacts" and got HESTIA's People merge: the engine knew nothing of the business's products.
//
// The same answer the left rail gives (components/IconRail.tsx): platform-api's decided entitlement for SPARK, OLIVER,
// STELLA and ARION, else the sign-in list of products (core.tenant_services); HESTIA is a FORGE software, so it is the
// sign-in list's forge_hestia (pages/forge/forgeSoftware.ts serviceKey). The Digital Presence How Tos (ARION's group)
// also hold Creative Studio, which My Brand opens: a business with My Brand counts as having that line.
//
// null for a line = not known (no answer yet, or no sign-in list): that line ranks as before. PURE.

import { productLockedOnRail } from "../productAccess";
import type { EntitlementPayload } from "../entitlements";
import { OWNED_LINES, type OwnedLine, type Owns } from "./corpus";

/** HESTIA's own key in the sign-in list of products. */
export const HESTIA_SERVICE_KEY = "forge_hestia";

export function ownsOf(payload: EntitlementPayload | null | undefined, ownedProducts: ReadonlySet<string>): Owns | null {
  const out: Partial<Record<OwnedLine, boolean | null>> = {};
  for (const line of OWNED_LINES) {
    if (line === "hestia") { out.hestia = ownedProducts.size ? ownedProducts.has(HESTIA_SERVICE_KEY) : null; continue; }
    const locked = productLockedOnRail(payload, ownedProducts, line);
    let has: boolean | null = locked === null ? null : !locked;
    if (line === "arion" && has !== true) {
      const brand = payload?.products?.my_brand;
      if (brand && brand.decided === true && brand.owned === true) has = true;
      else if (ownedProducts.has("my_brand")) has = true;
    }
    out[line] = has;
  }
  return Object.values(out).some((v) => v !== null) ? out : null;
}
