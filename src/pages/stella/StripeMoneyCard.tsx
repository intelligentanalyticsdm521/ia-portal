// StripeMoneyCard.tsx — "Stripe: fees and payouts" on Settings → Bank and card accounts (19 Oct 2026).
//
// GET  /ledger/stripe-money        what Stripe's ledger holds and what is booked
// POST /ledger/stripe-money/sync   pull the year so far, book it, match the payouts
import { useCallback, useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { Button } from "../../components/oliver/ui";
import { useStellaApi } from "../../hooks/useStellaApi";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { lastPullWords, stripeStatusWords, waitingWords, type StripeMoneyStatus } from "./stripeMoneyWords";
import { STELLA_STRIPE_LOCK_TITLE, STELLA_STRIPE_LOCK_LINE, STELLA_FREE_PAID_PILL } from "../../lib/stellaPlans";

type SyncAnswer = { message?: string; status?: StripeMoneyStatus };

/**
 * `locked` (STELLA Free, 13 Nov 2026): the catalog's stella_stripe_money is decided "not in your
 * plan". The card is one lock line and never calls the Stripe money API (it would refuse).
 */
export function StripeMoneyCard({ locked = false }: { locked?: boolean }) {
  if (locked) return <StripeMoneyLocked />;
  return <StripeMoneyOpen />;
}

function StripeMoneyLocked() {
  return (
    <div data-tour="stella-bank-stripe" data-stripe-money-locked style={{ background: "#fff", border: `1px solid ${STELLA_PETAL}`, borderRadius: 12, padding: "16px 18px", marginTop: 16, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#0B1C24" }}>{STELLA_STRIPE_LOCK_TITLE}</div>
        <span style={{ fontSize: 10, fontWeight: 700, color: "#5A7A8A", background: "#F1F5F9", padding: "2px 8px", borderRadius: 99, whiteSpace: "nowrap" }}>{STELLA_FREE_PAID_PILL}</span>
      </div>
      <div style={{ fontSize: 11.5, color: "#5A7A8A", lineHeight: 1.55 }}>{STELLA_STRIPE_LOCK_LINE}</div>
    </div>
  );
}

function StripeMoneyOpen() {
  const { get, post, ready } = useStellaApi();
  const [status, setStatus] = useState<StripeMoneyStatus | null>(null);
  const [pulling, setPulling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const s = await get<StripeMoneyStatus>("/ledger/stripe-money");
      setStatus(s || null);
    } catch (e) {
      console.error("[stella.bank] stripe money status failed", e);
      setProblem("Stripe's ledger could not be read right now.");
    }
  }, [get]);

  useEffect(() => { if (ready) reload(); }, [ready, reload]);

  const pull = async () => {
    setPulling(true); setNotice(null); setProblem(null);
    try {
      const r = await post<SyncAnswer>("/ledger/stripe-money/sync", {});
      setNotice(r?.message || "Pulled from Stripe.");
      if (r?.status) setStatus({ ...r.status, stripe_configured: status?.stripe_configured ?? true });
      else await reload();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setProblem(/stripe_not_configured/i.test(msg) ? "Stripe is not set up on this server, so there is nothing to pull." : `Stripe could not be read: ${msg}`);
    } finally {
      setPulling(false);
    }
  };

  return (
    <div data-tour="stella-bank-stripe" style={{ background: "#fff", border: `1px solid ${STELLA_RASPBERRY}55`, borderRadius: 12, padding: "16px 18px", marginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ width: 40, height: 40, borderRadius: 99, background: STELLA_PETAL, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Zap size={18} color={STELLA_RASPBERRY} />
        </span>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#0B1C24" }}>Stripe: fees and payouts</div>
        <span style={{ fontSize: 10, fontWeight: 700, color: STELLA_RASPBERRY, background: `${STELLA_RASPBERRY}14`, padding: "2px 8px", borderRadius: 99, whiteSpace: "nowrap" }}>Syncs by itself</span>
      </div>
      <div style={{ fontSize: 11.5, color: "#5A7A8A", lineHeight: 1.55, marginTop: 8, maxWidth: 720 }}>
        Every payment a customer makes through OLIVER stays in your books gross. Stripe's fee on it is booked to
        Bank &amp; Merchant Fees, and when the payout reaches your bank the deposit line is matched to those payments by
        itself — gross, fees, net, nothing counted twice. A platform fee you collect from a client lands as income the same way.
      </div>
      <div data-testid="stripe-money-status" style={{ fontSize: 12, color: "#0B1C24", marginTop: 10, lineHeight: 1.5 }}>{stripeStatusWords(status)}</div>
      {status?.last_pull_at && <div style={{ fontSize: 10, color: "#94A3B8", marginTop: 2 }}>{lastPullWords(status.last_pull_at)}</div>}
      {!!status?.waiting?.length && (
        <div style={{ marginTop: 8, fontSize: 11, color: "#5A7A8A", lineHeight: 1.6 }}>
          <div style={{ fontWeight: 700, color: "#0B1C24" }}>Payouts waiting for their bank line</div>
          {status.waiting.map((w) => <div key={w.payout_id}>{waitingWords(w)}</div>)}
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
        <Button variant="primary" size="sm" onClick={pull} disabled={pulling || !ready || status?.stripe_configured === false} loading={pulling}>
          {pulling ? "Reading Stripe…" : "Pull fees and payouts from Stripe"}
        </Button>
        <span style={{ fontSize: 10.5, color: "#94A3B8" }}>The year so far. New payments and payouts arrive on their own after that.</span>
      </div>
      {notice && <div role="status" style={{ marginTop: 8, fontSize: 11.5, color: "#166534", background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, padding: "6px 10px" }}>{notice}</div>}
      {problem && <div role="alert" style={{ marginTop: 8, fontSize: 11.5, color: "#B42318", background: "#FEF3F2", border: "1px solid #FECDCA", borderRadius: 8, padding: "6px 10px" }}>{problem}</div>}
    </div>
  );
}

export default StripeMoneyCard;
