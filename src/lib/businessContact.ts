// businessContact.ts — the business's own phone, address and opening hours, for the website's
// header and footer starts (Website Studio > Brand & Layout > Headers & footers).
//
// WHY (15 Nov 2026, clicked as Summit Lawn & Landscape): a new footer from a start said "Add your
// phone number" and "Your address" while the business profile had both. The starts now read them
// from the ONE business identity (platform-api GET /me/business-profile, borrowed.basics from
// core.tenants), so the owner does not type them twice. Missing pieces stay the starts' neutral words.
//
// Pure helpers below (contactFromBasics, hoursLine) are tested; the hook reads once per business.

import { useEffect, useState } from "react";
import { useAppState } from "../app/AppState";
import { useAccessToken } from "../auth/useAccessToken";
import { getBusinessProfile, type BusinessHours } from "./platformApi";

export interface BusinessContact {
  phone: string | null;
  address: string | null;
  hours: string | null;
}

const DAYS: Array<[string, string]> = [["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"], ["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"]];

/** "08:00" -> "8am", "17:30" -> "5:30pm", "12:00" -> "12pm". Null for anything it cannot read. */
export function clockWords(t: string | null | undefined): string | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t ?? "").trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${min ? `:${String(min).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
}

/**
 * Opening hours in one line, days with the same times grouped: "Mon to Fri, 8am to 5pm; Sat, 9am to 12pm".
 * Closed days are left out. Null when no day has hours.
 */
export function hoursLine(h: BusinessHours | null | undefined): string | null {
  if (!h || typeof h !== "object") return null;
  const day = (k: string) => {
    const v = (h as Record<string, { open: string | null; close: string | null; closed: boolean } | undefined>)[k];
    if (!v || v.closed) return null;
    const o = clockWords(v.open);
    const c = clockWords(v.close);
    return o && c ? `${o} to ${c}` : null;
  };
  const runs: Array<{ from: string; to: string; times: string }> = [];
  for (const [k, label] of DAYS) {
    const t = day(k);
    const last = runs[runs.length - 1];
    if (t && last && last.times === t && last.to === DAYS[DAYS.findIndex(([d]) => d === k) - 1]?.[1]) last.to = label;
    else if (t) runs.push({ from: label, to: label, times: t });
  }
  if (!runs.length) return null;
  return runs.map((r) => `${r.from === r.to ? r.from : `${r.from} to ${r.to}`}, ${r.times}`).join("; ");
}

/** The phone, one-line address and hours from the profile's borrowed basics. */
export function contactFromBasics(b: Record<string, unknown> | null | undefined): BusinessContact {
  const s = (k: string) => { const v = b?.[k]; return typeof v === "string" && v.trim() ? v.trim() : null; };
  const cityLine = [s("city"), [s("stateProvince"), s("postalCode")].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const address = [s("addressLine1"), s("addressLine2"), cityLine].filter(Boolean).join(", ") || null;
  return { phone: s("primaryContactPhone"), address, hours: hoursLine((b?.businessHours ?? null) as BusinessHours | null) };
}

/**
 * The business's own facts a Custom field prints (design/widgets/offered.ts CUSTOM_FIELDS), by the
 * field's key, from the same borrowed basics: only the ones the profile really has (26 Nov 2026).
 */
export function factsFromBasics(b: Record<string, unknown> | null | undefined): Record<string, string> {
  const s = (k: string) => { const v = b?.[k]; return typeof v === "string" && v.trim() ? v.trim() : null; };
  const c = contactFromBasics(b);
  const out: Record<string, string> = {};
  const put = (key: string, v: string | null) => { if (v) out[key] = v; };
  put("business.name", s("businessName"));
  put("business.phone", c.phone);
  put("business.email", s("primaryContactEmail") ?? s("supportEmail"));
  put("business.address", c.address);
  put("business.city", s("city"));
  put("business.website", s("websiteUrl"));
  put("business.hours", c.hours);
  return out;
}

const factsCache = new Map<string, Promise<Record<string, string>>>();

/** A reader for the active business's facts, asked only when somebody presses the button (one read per business). */
export function useBusinessFactsReader(): () => Promise<Record<string, string>> {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const tid = String(activeTenantId || "").toLowerCase();
  return () => {
    if (!tid) return Promise.resolve({});
    let p = factsCache.get(tid);
    if (!p) {
      p = (async () => {
        const t = await getToken();
        const res = await getBusinessProfile({ baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: t.accessToken, tenantId: tid });
        return factsFromBasics((res?.borrowed?.basics?.value ?? null) as Record<string, unknown> | null);
      })();
      // A failed read is asked again next time, never remembered as "no details".
      p.catch(() => factsCache.delete(tid));
      factsCache.set(tid, p);
    }
    return p;
  };
}

const cache = new Map<string, Promise<BusinessContact>>();
const EMPTY: BusinessContact = { phone: null, address: null, hours: null };

/** The active business's phone, address and hours; all null until read, or when they cannot be. */
export function useBusinessContact(): BusinessContact {
  const { activeTenantId } = useAppState();
  const { getToken, activeAccount } = useAccessToken();
  const tid = String(activeTenantId || "").toLowerCase();
  // Kept WITH the business it was read for (code sweep 1210 S10): after an
  // in-app business switch the previous business's phone, address and hours
  // are never shown or saved, not even until the new read answers.
  const [contact, setContact] = useState<{ tid: string; value: BusinessContact } | null>(null);
  useEffect(() => {
    if (!tid || !activeAccount) return;
    let alive = true;
    let p = cache.get(tid);
    if (!p) {
      p = (async () => {
        const t = await getToken();
        const res = await getBusinessProfile({ baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: t.accessToken, tenantId: tid });
        return contactFromBasics((res?.borrowed?.basics?.value ?? null) as Record<string, unknown> | null);
      })().catch(() => EMPTY);
      cache.set(tid, p);
    }
    p.then((c) => { if (alive) setContact({ tid, value: c }); });
    return () => { alive = false; };
  }, [tid, activeAccount, getToken]);
  return contact && contact.tid === tid ? contact.value : EMPTY;
}

const websiteCache = new Map<string, Promise<string | null>>();

/** The website typed on the Business Profile (null until read, or when there is none). Read once per business. */
export function useBusinessWebsite(): string | null {
  const { activeTenantId } = useAppState();
  const { getToken, activeAccount } = useAccessToken();
  const tid = String(activeTenantId || "").toLowerCase();
  const [site, setSite] = useState<string | null>(null);
  useEffect(() => {
    if (!tid || !activeAccount) return;
    let alive = true;
    let p = websiteCache.get(tid);
    if (!p) {
      p = (async () => {
        const t = await getToken();
        const res = await getBusinessProfile({ baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: t.accessToken, tenantId: tid });
        return factsFromBasics((res?.borrowed?.basics?.value ?? null) as Record<string, unknown> | null)["business.website"] ?? null;
      })().catch(() => null);
      websiteCache.set(tid, p);
    }
    p.then((w) => { if (alive) setSite(w); });
    return () => { alive = false; };
  }, [tid, activeAccount, getToken]);
  return site;
}

const taglineCache = new Map<string, Promise<string | null>>();

/** The active business's one-line tagline from its Business Profile; null until read, or when it cannot be. */
export function useBusinessTagline(): string | null {
  const { activeTenantId } = useAppState();
  const { getToken, activeAccount } = useAccessToken();
  const tid = String(activeTenantId || "").toLowerCase();
  const [tagline, setTagline] = useState<{ tid: string; value: string | null } | null>(null);
  useEffect(() => {
    if (!tid || !activeAccount) return;
    let alive = true;
    let p = taglineCache.get(tid);
    if (!p) {
      p = (async () => {
        const t = await getToken();
        const res = await getBusinessProfile({ baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: t.accessToken, tenantId: tid });
        const v = res?.profile?.tagline;
        return typeof v === "string" && v.trim() ? v.trim() : null;
      })().catch(() => null);
      taglineCache.set(tid, p);
    }
    p.then((v) => { if (alive) setTagline({ tid, value: v }); });
    return () => { alive = false; };
  }, [tid, activeAccount, getToken]);
  return tagline && tagline.tid === tid ? tagline.value : null;
}
