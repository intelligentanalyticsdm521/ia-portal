// AddonsSection - Plan & Pricing > Add-ons (item 3.8): every add-on of the products a business has,
// bought, changed and removed in the app. Built to walks/MOCKUP_ADDON_PURCHASE_2026-11-10.html:
//   1. a card per product (OLIVER, ARION, SPARK) with each add-on's price and its one control
//   2. adding one: the price before anything is charged (POST /addons/quote, then /addons/buy with
//      the numbers the business saw; a changed or 15-minute-old price is refused and the new one shows)
//   3. removing one (the unused time off the next bill, or on until the end of the period)
//   4. when the plan changes: a notice for an add-on the plan now includes or no longer fits; nothing
//      is removed for the business (the mockup's question 1, Recommended)
// Section 5 (usage past the plan) is SparkUsagePastPlan, on the SPARK plan page.
//
// Every price, tier and refusal is oliver-api's (GET /addons/offers, the feature catalog); the words are
// lib/addonOffers.ts. While oliver-api's ADDON_BILLING_MODE is not "apply" nothing reaches Stripe: the
// dialog says so before the click and after it.
//
// Gate D (it replaces OliverAddonsPanel, 23 Oct 2026): that panel's features, from its code, are all here:
// the #oliver-addons address (the old menu row lands on it) and its scroll, loading and "could not be
// read, Try again", the legacy list (GET /addons/catalog, empty since SMS-6) with Subscribe, and a legacy
// subscription (GET /addons/subscriptions) with its renewal, usage and Cancel at period end.
// test/addon-purchase-screens.test.mjs holds that list as a parity test.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useBillingViewer } from "../../hooks/useBillingViewer";
import { useAppState } from "../../app/AppState";
import { isPlatformOwner } from "../../lib/currentPlan";
import { SWITCH_TO_OWN_BUSINESS } from "../../lib/productAccess";
import { leaveForCheckout } from "../../lib/leaveForCheckout";
import {
  productCards, fitNotice, dialogTitle, quoteLines, quoteLead, confirmLabel, keepPriceWords, chargeNote, refusalOf,
  money, cardName, shortDate, DRY_RUN_NOTE, DRY_RUN_DONE,
  type AddonOffers, type AddonOffer, type AddonQuote, type AddonRow,
} from "../../lib/addonOffers";

export interface AddonsApi {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
}

interface LegacyAddon { key: string; name: string; price_monthly: number; description: string; stripe_price_configured: boolean }
interface LegacySub { addon_key: string; is_active: boolean; current_period_end: string | null; included_units: number | null; used_units_this_period: number }

const ACCENT = "#E64A28";
const BTN = "inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-55";
const BTN_PRIMARY = `${BTN} border-transparent text-white`;
const BTN_PLAIN = `${BTN} border-gray-300 bg-white text-gray-800 hover:bg-gray-50`;

/** Plan & Pricing's Add-ons section, wired to OLIVER's API and the viewer. */
export function AddonsSection() {
  const api = useOliverApi();
  const viewer = useBillingViewer();
  const { activeTenantId } = useAppState();
  // The platform account has every product included and buys nothing (oliver-api refuses it too).
  if (isPlatformOwner(activeTenantId)) return null;
  return <AddonsSectionView api={api} ready={api.ready} canBill={viewer === "admin"} viewer={viewer} />;
}

export type Open =
  | { kind: "buy"; offer: AddonOffer; rungs?: AddonOffer[] }
  | { kind: "change"; offer: AddonOffer; rungs?: AddonOffer[] }
  | { kind: "remove"; offer: AddonOffer; rungs?: AddonOffer[] };

/** The section itself (the API handed in, so a test can render it). */
export function AddonsSectionView({ api, ready = true, canBill, viewer = "admin" }: { api: AddonsApi; ready?: boolean; canBill: boolean; viewer?: string }) {
  const [offers, setOffers] = useState<AddonOffers | null>(null);
  const [legacy, setLegacy] = useState<LegacyAddon[]>([]);
  const [legacySubs, setLegacySubs] = useState<LegacySub[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busyLegacy, setBusyLegacy] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [o, c, s] = await Promise.all([
        api.get<AddonOffers>("/addons/offers"),
        api.get<LegacyAddon[]>("/addons/catalog").catch(() => []),
        api.get<LegacySub[]>("/addons/subscriptions").catch(() => []),
      ]);
      setOffers(o || null);
      setLegacy(Array.isArray(c) ? c : []);
      setLegacySubs(Array.isArray(s) ? s : []);
    } catch (e) {
      setError(refusalOf(e, "Your add-ons could not be read just now.").message);
    } finally { setLoading(false); }
  }, [api]);

  useEffect(() => { if (ready) reload(); }, [ready, reload]);
  // The old OLIVER add-ons address (and the new one) land here: bring the section into view.
  useEffect(() => {
    if (window.location.hash !== "#oliver-addons" && window.location.hash !== "#addons") return;
    const t = setTimeout(() => document.getElementById("oliver-addons")?.scrollIntoView?.({ block: "start" }), 50);
    return () => clearTimeout(t);
  }, [offers]);

  const cards = useMemo(() => productCards(offers, canBill), [offers, canBill]);
  const notices = useMemo(() => (offers ? offers.fit.map((f) => fitNotice(f, offers)).filter(Boolean) : []) as NonNullable<ReturnType<typeof fitNotice>>[], [offers]);
  const activeLegacy = legacySubs.filter((s) => s.is_active);

  // A business with none of the products add-ons are sold on sees nothing here.
  if (!loading && !error && !cards.length && !legacy.length && !activeLegacy.length) return null;

  const act = (row: AddonRow) => {
    if (!row.action || row.action.kind === "disabled") return;
    setNote(null);
    if (row.action.kind === "remove") setOpen({ kind: "remove", offer: row.offer });
    else if (row.action.kind === "change") setOpen({ kind: "change", offer: row.offer, rungs: row.rungs });
    else setOpen({ kind: "buy", offer: row.offer, rungs: row.rungs });
  };

  async function legacySubscribe(key: string) {
    setBusyLegacy(key);
    try {
      const r = await api.post<{ checkout_url: string }>("/addons/subscribe", { addon_key: key });
      if (r?.checkout_url) leaveForCheckout(r.checkout_url);
    } catch (e) { setNote(refusalOf(e).message); }
    finally { setBusyLegacy(null); }
  }
  async function legacyCancel(key: string) {
    if (!window.confirm(`Cancel ${key} at the end of the current billing period? You'll keep it until then.`)) return;
    setBusyLegacy(key);
    try { await api.post(`/addons/cancel/${key}`); await reload(); }
    catch (e) { setNote(refusalOf(e).message); }
    finally { setBusyLegacy(null); }
  }

  return (
    <div id="oliver-addons" data-addons data-tour="addons" className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">Add-ons</h2>
        <p className="text-sm text-slate-500">Extras for the products you have. You see the price before anything is charged.</p>
      </div>
      {!canBill && (
        <div className="rounded-md border bg-gray-50 p-3 text-sm text-gray-700" data-addons-viewer-note>
          {viewer === "viewing_client" ? `You're viewing a client's business. ${SWITCH_TO_OWN_BUSINESS}` : "Only a business admin can add or remove add-ons. Ask an admin on your team."}
        </div>
      )}
      {loading && !offers && <div className="rounded-md border bg-gray-50 p-3 text-sm text-gray-500">Loading your add-ons…</div>}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700" data-addons-error>
          {error} <button type="button" className="font-semibold underline" onClick={() => reload()}>Try again</button>
        </div>
      )}
      {note && <div className="rounded-md border bg-gray-50 p-3 text-sm text-gray-700" data-addons-note>{note}</div>}

      {notices.length > 0 && (
        <div className="space-y-2" data-addons-notices data-tour="addons-notices">
          {notices.map((n) => (
            <div key={n.key} className="flex flex-wrap items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900" data-addon-notice={n.key}>
              <span className="flex-1 min-w-[16rem]">{n.text}</span>
              {canBill && (
                <button type="button" className={BTN_PLAIN} onClick={() => { const o = offers?.items.find((x) => x.key === n.key); if (o) setOpen({ kind: "remove", offer: o }); }}>{n.remove}</button>
              )}
              {n.moveBack && <Link to={n.moveBack.to} className={BTN_PLAIN}>{n.moveBack.label}</Link>}
            </div>
          ))}
        </div>
      )}

      {cards.map((c) => (
        <div key={c.product} className="rounded-lg border bg-white p-4" data-addons-card={c.product}>
          <h3 className="text-sm font-bold tracking-wide text-slate-900">{c.name}</h3>
          <div className="mt-1 divide-y">
            {c.rows.map((r) => (
              <div key={r.key} className="flex flex-wrap items-center justify-between gap-3 py-2.5" data-addon-row={r.key}>
                <div className="min-w-0 flex-[1_1_260px]">
                  <div className="text-sm font-semibold text-slate-900">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.desc}</div>
                </div>
                {r.price && <span className="whitespace-nowrap text-sm font-bold text-slate-900" data-addon-price>{r.price}</span>}
                {r.pill && (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${r.pill.tone === "on" ? "bg-emerald-50 text-emerald-700" : "border border-gray-200 bg-gray-50 text-gray-500"}`} data-addon-pill>{r.pill.text}</span>
                )}
                {r.action && (
                  <button
                    type="button"
                    data-addon-action={r.action.kind}
                    disabled={r.action.kind === "disabled"}
                    onClick={() => act(r)}
                    className={r.action.primary ? BTN_PRIMARY : BTN_PLAIN}
                    style={r.action.primary ? { background: ACCENT } : undefined}
                  >{r.action.label}</button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {(legacy.length > 0 || activeLegacy.length > 0) && (
        <div className="rounded-lg border bg-white p-4" data-addons-legacy>
          <h3 className="text-sm font-bold tracking-wide text-slate-900">Earlier add-ons</h3>
          <div className="mt-1 divide-y">
            {legacy.map((a) => (
              <div key={a.key} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div className="min-w-0 flex-[1_1_260px]"><div className="text-sm font-semibold">{a.name}</div><div className="text-xs text-slate-500">{a.description}</div></div>
                <span className="text-sm font-bold">{money(Math.round(a.price_monthly * 100))} a month</span>
                {canBill && !activeLegacy.some((s) => s.addon_key === a.key) && (
                  <button type="button" className={BTN_PLAIN} disabled={busyLegacy === a.key || !a.stripe_price_configured} onClick={() => legacySubscribe(a.key)}>
                    {a.stripe_price_configured ? "Subscribe" : "Not yet available"}
                  </button>
                )}
              </div>
            ))}
            {activeLegacy.map((s) => (
              <div key={s.addon_key} className="flex flex-wrap items-center justify-between gap-3 py-2.5" data-addon-legacy-sub={s.addon_key}>
                <div className="min-w-0 flex-[1_1_260px]">
                  <div className="text-sm font-semibold">{s.addon_key}</div>
                  <div className="text-xs text-slate-500">
                    {s.included_units ? `Used this period: ${Number(s.used_units_this_period || 0).toLocaleString()} of ${s.included_units.toLocaleString()}. ` : ""}
                    {s.current_period_end ? `Renews ${new Date(s.current_period_end).toLocaleDateString()}.` : ""}
                  </div>
                </div>
                {canBill && (
                  <button type="button" className={BTN_PLAIN} disabled={busyLegacy === s.addon_key} onClick={() => legacyCancel(s.addon_key)}>Cancel at period end</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {open && (
        <AddonDialog
          api={api}
          open={open}
          mode={offers?.mode || "dry_run"}
          onClose={() => setOpen(null)}
          onDone={(msg) => { setOpen(null); setNote(msg); reload(); }}
        />
      )}
    </div>
  );
}

type DialogStage = "pick" | "quote" | "done";

/** The window that shows the price before anything is charged (mockup sections 2 and 3). Also opened by FORGE Plan &
 *  Pricing's Extra staff users row (19 Nov 2026) with the number the business set there (`initialQty`). */
export function AddonDialog({ api, open, mode, onClose, onDone, initialQty }: { api: AddonsApi; open: Open; mode: string; onClose: () => void; onDone: (msg: string) => void; initialQty?: number }) {
  const offer = open.offer;
  const isFamily = !!open.rungs?.length;
  const heldRung = isFamily ? open.rungs!.find((o) => o.held && o.held.quantity > 0) || null : null;
  const heldQty = offer.sale === "quantity" ? offer.held?.quantity || 0 : 0;
  const [action, setAction] = useState<"buy" | "remove">(open.kind === "remove" ? "remove" : "buy");
  const [key, setKey] = useState<string | null>(isFamily && open.kind !== "remove" ? null : offer.key);
  const [qty, setQty] = useState(initialQty && initialQty > 0 ? Math.floor(initialQty) : 1);
  const [quote, setQuote] = useState<AddonQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const stage: DialogStage = done ? "done" : key ? "quote" : "pick";

  const target = useMemo(() => (key ? (open.rungs || []).find((o) => o.key === key) || offer : offer), [key, open.rungs, offer]);

  const ask = useCallback(async () => {
    if (!key) return;
    setBusy(true); setMsg(null);
    try {
      const body = action === "remove"
        ? { key, action: "remove", ...(target.sale === "quantity" ? { quantity: qty } : {}) }
        : { key, quantity: target.sale === "quantity" ? qty : 1 };
      const r = await api.post<{ quote: AddonQuote }>("/addons/quote", body);
      setQuote(r?.quote ? { ...r.quote, sale: target.sale, unit_words: target.unit_words } : null);
    } catch (e) {
      setQuote(null);
      setMsg(refusalOf(e).message);
    } finally { setBusy(false); }
  }, [api, key, action, qty, target]);

  useEffect(() => { ask(); }, [ask]);

  async function confirm() {
    if (!quote) return;
    setBusy(true); setMsg(null);
    try {
      const path = quote.action === "remove" ? "/addons/remove" : "/addons/buy";
      const expected = quote.action === "remove"
        ? { monthly_after_cents: quote.monthly_after_cents, next_bill_credit_cents: quote.next_bill_credit_cents }
        : { due_now_cents: quote.due_now_cents, monthly_after_cents: quote.monthly_after_cents };
      const r = await api.post<{ dry_run?: boolean; checkout_url?: string }>(path, {
        key: quote.key, quantity: quote.quantity, proration_date: quote.proration_date, expected,
      });
      if (r?.checkout_url) { leaveForCheckout(r.checkout_url); return; }
      if (r?.dry_run) { setDone(DRY_RUN_DONE); return; }
      onDone(quote.action === "remove"
        ? (quote.ends === "period_end" ? `${cardName(quote)} stays on until ${shortDate(quote.ends_at) || "the end of this billing period"}, then ends.` : `${cardName(quote)} changed. The unused time comes off your next bill.`)
        : `${cardName(quote)} is on your plan.`);
    } catch (e) {
      const ref = refusalOf(e);
      setMsg(ref.message);
      // A changed or old price: the new quote shows, and nothing was charged.
      if (ref.quote) setQuote({ ...ref.quote, sale: target.sale, unit_words: target.unit_words });
    } finally { setBusy(false); }
  }

  const replacesName = quote?.replaces ? (open.rungs || []).find((o) => o.key === quote.replaces)?.name || null : null;
  const canAddMore = offer.sale === "quantity" && open.kind === "change";
  const maxRemove = Math.max(1, heldQty);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" data-addon-dialog>
      <div className="w-full max-w-md space-y-3 rounded-lg bg-white p-5 shadow-lg">
        {stage === "pick" && (
          <>
            <h3 className="text-lg font-semibold text-gray-900">{heldRung ? "Change Digital Marketing" : "Choose Digital Marketing"}</h3>
            <div className="space-y-2" data-addon-rungs>
              {(open.rungs || []).map((o) => {
                const isHeld = heldRung?.key === o.key;
                return (
                  <button key={o.key} type="button" disabled={isHeld || !o.on_sale} onClick={() => { setAction("buy"); setKey(o.key); }}
                    className="flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm hover:bg-gray-50 disabled:opacity-55" data-addon-rung={o.rung || ""}>
                    <span><b>{cardName(o).replace(/^Digital Marketing\s+/, "")}</b> <span className="text-gray-500">{o.units} campaign{o.units === 1 ? "" : "s"}</span></span>
                    <span className="font-bold">{isHeld ? "Your level" : `${money(o.price_cents)} a month`}</span>
                  </button>
                );
              })}
              {heldRung && (
                <button type="button" className="text-sm font-semibold text-gray-700 underline" onClick={() => { setAction("remove"); setKey(heldRung.key); }}>Remove Digital Marketing</button>
              )}
            </div>
            <div className="flex justify-end"><button type="button" className={BTN_PLAIN} onClick={onClose}>Cancel</button></div>
          </>
        )}

        {stage === "quote" && (
          <>
            <h3 className="text-lg font-semibold text-gray-900" data-addon-dialog-title>{quote ? dialogTitle(quote, replacesName) : cardName(target)}</h3>
            {offer.sale === "quantity" && (
              <div className="flex flex-wrap items-center gap-2 text-sm" data-addon-stepper>
                {action === "buy" ? (
                  <span>{heldQty ? `You have ${heldQty}. Add` : "How many"}</span>
                ) : (
                  <span>You have {heldQty}. Remove</span>
                )}
                <span className="inline-flex overflow-hidden rounded-md border">
                  <button type="button" aria-label="One fewer" className="px-3 py-1" disabled={busy || qty <= 1} onClick={() => setQty((v) => Math.max(1, v - 1))}>-</button>
                  <b className="border-x px-3.5 py-1" data-addon-qty>{qty}</b>
                  <button type="button" aria-label="One more" className="px-3 py-1" disabled={busy || (action === "remove" && qty >= maxRemove)} onClick={() => setQty((v) => v + 1)}>+</button>
                </span>
                {canAddMore && (
                  <button type="button" className="text-xs font-semibold underline" onClick={() => { setQty(1); setAction(action === "buy" ? "remove" : "buy"); }}>
                    {action === "buy" ? "Remove some instead" : "Add more instead"}
                  </button>
                )}
              </div>
            )}
            {busy && !quote && <p className="text-sm text-gray-500">Working out the price…</p>}
            {quote && (
              <>
                {quoteLead(quote) && <p className="text-sm text-gray-800" data-addon-lead>{quoteLead(quote)}</p>}
                {quoteLines(quote, replacesName).length > 0 && (
                  <table className="w-full text-sm" data-addon-lines>
                    <tbody>
                      {quoteLines(quote, replacesName).map(([w, a, bold]) => (
                        <tr key={w} className="border-t"><td className="py-1.5 pr-2">{w}</td><td className="whitespace-nowrap py-1.5 text-right">{bold ? <b>{a}</b> : a}</td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {keepPriceWords(quote) && <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700" data-addon-keep-price>{keepPriceWords(quote)}</p>}
                {chargeNote(quote) && <p className="text-xs text-gray-500">{chargeNote(quote)}</p>}
                {quote.mode !== "apply" && mode !== "apply" && <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900" data-addon-dry-run>{DRY_RUN_NOTE}</p>}
              </>
            )}
            {msg && <p className="text-sm text-red-700" data-addon-msg>{msg}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={BTN_PRIMARY} style={{ background: ACCENT }} disabled={busy || !quote} onClick={confirm} data-addon-confirm>
                {busy && quote ? "Working…" : quote ? confirmLabel(quote) : "Add"}
              </button>
              <button type="button" className={BTN_PLAIN} onClick={onClose} disabled={busy && !!quote}>{action === "remove" ? "Keep" : "Cancel"}</button>
            </div>
          </>
        )}

        {stage === "done" && (
          <>
            <h3 className="text-lg font-semibold text-gray-900">{quote ? dialogTitle(quote, replacesName) : cardName(offer)}</h3>
            <p className="text-sm text-gray-800" data-addon-done>{done}</p>
            <div className="flex justify-end"><button type="button" className={BTN_PLAIN} onClick={onClose}>Close</button></div>
          </>
        )}
      </div>
    </div>
  );
}

export default AddonsSection;
