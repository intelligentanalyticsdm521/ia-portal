// components/stella/StellaBankSyncAddon.tsx - "Add automatic bank sync, $9.99 a month" on STELLA Free.
//
// SCOPE_STELLA_FREE_2026-11-13 (approved 12 Nov 2026), answers 2 and 5: one bank login (every
// account behind it) per add-on, up to 3 logins by quantity; its Stripe price joins a later add-on
// price run. Until that price is live the catalog row stella_bank_sync_addon is coming_soon, and
// this button reads "Coming soon" and does nothing. Bought after sign-up only (Settings > Bank and
// card accounts, or Plan & Pricing), so the sign-up Free card stays "no card".
//
// Once the row is live it buys through oliver-api's add-on purchase (lib/addonPurchase.js, 3.8):
// POST /addons/quote shows what is charged now and each month, then POST /addons/buy with that
// quote; a business with no subscription goes to a payment page for a new monthly one.
import { useState } from "react";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { useOliverApi } from "../../hooks/useOliverApi";
import { leaveForCheckout } from "../../lib/leaveForCheckout";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { money, STELLA_BANK_SYNC_ADD, STELLA_COMING_SOON } from "../../lib/stellaPlans";

export const BANK_SYNC_ADDON_KEY = "stella_bank_sync_addon";
const ACCENT = PRODUCT_COLORS.stella;

interface Quote {
  quantity: number;
  due_now_cents: number;
  monthly_after_cents: number;
  proration_date: number;
}

/** The add-on can be bought only when its catalog row is live (a price exists). PURE. */
export function bankSyncOnSale(entry: { availability?: string | null } | null | undefined): boolean {
  return String(entry?.availability || "").toLowerCase() === "live";
}

export function StellaBankSyncAddon({ className = "" }: { className?: string }) {
  const gate = useFeatureGate();
  const api = useOliverApi();
  const live = bankSyncOnSale(gate.entry(BANK_SYNC_ADDON_KEY));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const btn = `inline-flex items-center justify-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed ${className}`;
  if (!live) {
    return (
      <button type="button" disabled data-bank-sync-addon="coming_soon" className={`${btn} bg-white opacity-80`} style={{ borderColor: ACCENT, color: ACCENT }}>
        <span>{STELLA_BANK_SYNC_ADD}</span>
        <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${ACCENT}1A`, color: ACCENT }}>{STELLA_COMING_SOON}</span>
      </button>
    );
  }

  const ask = async () => {
    setBusy(true); setNote(null);
    try {
      const r = await api.post<{ quote: Quote }>("/addons/quote", { key: BANK_SYNC_ADDON_KEY, quantity: 1 });
      setQuote(r?.quote || null);
    } catch (e) {
      setNote(e instanceof Error && e.message ? e.message : "Bank sync could not be priced just now. Try again in a minute.");
    } finally { setBusy(false); }
  };
  const buy = async () => {
    if (!quote) return;
    setBusy(true); setNote(null);
    try {
      const r = await api.post<{ checkout_url?: string; dry_run?: boolean }>("/addons/buy", {
        key: BANK_SYNC_ADDON_KEY, quantity: quote.quantity, proration_date: quote.proration_date,
        expected: { due_now_cents: quote.due_now_cents, monthly_after_cents: quote.monthly_after_cents },
      });
      if (r?.checkout_url) { leaveForCheckout(r.checkout_url); return; }
      setQuote(null);
      setNote(r?.dry_run ? "Billing is in test mode here, so nothing was charged." : "Automatic bank sync is on. Connect your bank under Settings > Bank and card accounts.");
    } catch (e) {
      setNote(e instanceof Error && e.message ? e.message : "Nothing was charged and nothing changed. Try again in a minute.");
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col gap-1.5" data-bank-sync-addon="live">
      {!quote ? (
        <button type="button" onClick={ask} disabled={busy} className={`${btn} bg-white hover:bg-gray-50`} style={{ borderColor: ACCENT, color: ACCENT }}>
          {busy ? "Working…" : STELLA_BANK_SYNC_ADD}
        </button>
      ) : (
        <div className="rounded-md border border-gray-200 bg-gray-50 p-2.5 text-xs text-gray-700">
          <p>Due now {money(quote.due_now_cents / 100)}, then {money(quote.monthly_after_cents / 100)} a month. One bank login, every account behind it.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={buy} disabled={busy} className="rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" style={{ background: ACCENT }}>
              {busy ? "Working…" : "Add bank sync"}
            </button>
            <button type="button" onClick={() => setQuote(null)} disabled={busy} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700">Cancel</button>
          </div>
        </div>
      )}
      {note && <p className="text-xs text-gray-600">{note}</p>}
    </div>
  );
}

export default StellaBankSyncAddon;
