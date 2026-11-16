// hooks/useSendingHealth.ts - the business's email sending health (LUMEN GET
// /api/v1/email/sending-health), for the Sending limits card, the paused banner
// on every SPARK page and the campaign Send button (MOCKUP_EMAIL_SENDING_LIMITS
// _2026-11-10 screens 1 to 3).
//
// Moving between SPARK pages must not ask LUMEN (and iadm-webhooks behind it)
// the same question every time, so the answer is kept for two minutes per
// business in sessionStorage (convention_data_fetching). `fresh` skips the copy:
// the card on Deliverability always reads the latest numbers. A failed read is
// null and quiet: a banner is never worth an error on someone's page, and the
// send itself is still checked by the server.
import { useEffect, useState } from "react";
import { useSparkApi } from "./useSparkApi";
import { getCurrentTenantOverride } from "../lib/tenantContext";
import type { SendingHealth } from "../lib/emailSending";

const KEY = "iadm.portal.spark.sendingHealth";
const TTL_MS = 2 * 60 * 1000;

/** The business the SPARK calls go to (view-as first, then the active one), as lib/sparkApi picks it. */
function businessNow(): string {
  try {
    return String(getCurrentTenantOverride() || localStorage.getItem("iadm.portal.activeTenantId") || "").trim().toLowerCase();
  } catch { return ""; }
}

/** The kept answer, only when it is this business's and under two minutes old. */
function readCopy(): SendingHealth | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as { at: number; business: string; data: SendingHealth };
    return c && Date.now() - c.at < TTL_MS && c.business === businessNow() ? c.data : null;
  } catch { return null; }
}

export function useSendingHealth({ fresh = false }: { fresh?: boolean } = {}) {
  const { get, ready } = useSparkApi();
  const [health, setHealth] = useState<SendingHealth | null>(() => (fresh ? null : readCopy()));
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    if (!fresh) {
      const copy = readCopy();
      if (copy) { setHealth(copy); setLoading(false); return; }
    }
    (async () => {
      try {
        const r = await get<{ data: SendingHealth }>("/api/v1/email/sending-health");
        if (cancelled) return;
        const data = r?.data || null;
        setHealth(data); setFailed(!data);
        try { if (data) sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), business: businessNow(), data })); } catch { /* private browsing */ }
      } catch {
        if (!cancelled) { setHealth(null); setFailed(true); }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [get, ready, fresh]);

  return { health, failed, loading };
}

/** Forget the kept copy (a send was refused as paused: the banner should know at once). */
export function forgetSendingHealth() {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}
