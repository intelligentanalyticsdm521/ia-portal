// SendingDomainCard — "Sending domain for Cold Emails" on Settings -> SPARK -> Senders.
//
// 28 Oct 2026, Brandon's approved mockup (cold_email_sending_domain_card_v1):
// "Cold Emails", not "Lead Gen"; no prices and no free-email line; the button
// reads "OK, set up <domain>"; the sending mailboxes are suggested from the
// owner's name and the owner can change any of them; "Pick your own" results
// say only "Use this one ($5.00 a month)".
//
// Every Lead Gen business sends its cold email from its own sending domain and
// mailboxes, never from its everyday address (Brandon 27 Oct 2026; scope
// SCOPE_LEADGEN_SENDING_DOMAINS_AND_MAILBOXES_2026-10-27; LUMEN
// routes/coldSendingDomain.js). Before one is set up the card shows the domain
// we would buy, its first-year and renewal price, the mailboxes the plan comes
// with and the free email, and ONE "OK, buy" button that buys exactly that
// domain. After: the domain, where it is, and each mailbox's sends today of
// today's cap (the warm-up: 20 the first day, +5 a day, 50 at most). "Pick your
// own sending domain" ($5 a month) searches the same way.

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Globe, Mail, Loader2, Search, Check, AlertTriangle } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import {
  type SendingDomainState, type SendingQuote, type FreeEmail,
  dollars, statusLabel, mailboxLine, refusalBody, refusalMessage,
} from "../../lib/sendingDomain";

interface QuoteAnswer {
  ok: boolean;
  already?: boolean;
  quote: SendingQuote | null;
  domain: string | null;
  mailboxes: string[];
  free_email: FreeEmail | null;
  message: string | null;
}
interface SearchAnswer { ok: boolean; results: SendingQuote[]; message: string | null; pick_own: { monthly_cents: number; active: boolean } }

export function SendingDomainCard({ onState }: { onState?: (s: SendingDomainState | null) => void } = {}) {
  const { get, post, ready } = useSparkApi();
  const [state, setState] = useState<SendingDomainState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [quote, setQuote] = useState<QuoteAnswer | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [pickOpen, setPickOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<SearchAnswer | null>(null);
  const [pickMessage, setPickMessage] = useState<string | null>(null);
  // The sending mailbox names (the part before the @): suggested from the
  // owner's name by the quote; the owner can change any of them.
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    if (quote?.mailboxes?.length) setNames(quote.mailboxes.map((m) => String(m).split("@")[0]));
  }, [quote]);
  const namesBody = names.length ? { mailbox_names: names.map((n) => n.trim().toLowerCase()) } : {};

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const next = await get<SendingDomainState>("/api/v1/sending-domain");
      setState(next);
      // The Senders header names this domain too (PBP-46, D-SENDERS-HEADER-COUNT, 29 Nov 2026).
      onState?.(next);
    } catch (e) {
      setLoadError(refusalMessage(e, "We couldn't load your sending domain just now. Try again in a minute."));
    }
  }, [get]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const fetchQuote = useCallback(async () => {
    setQuoting(true);
    setQuoteError(null);
    try {
      setQuote(await post<QuoteAnswer>("/api/v1/sending-domain/quote", {}));
    } catch (e) {
      setQuoteError(refusalMessage(e));
    } finally {
      setQuoting(false);
    }
  }, [post]);

  // No sending domain yet: find the one we would buy straight away (it buys nothing).
  useEffect(() => {
    if (state && state.has_leads && !state.domain && !state.status_unknown && state.business_domain && !quote && !quoting && !quoteError) void fetchQuote();
  }, [state, quote, quoting, quoteError, fetchQuote]);

  async function buy() {
    if (!quote?.quote) return;
    setBuying(true);
    setQuoteError(null);
    try {
      const r = await post<{ ok: boolean; domain: string; message: string | null }>("/api/v1/sending-domain/confirm", { domain: quote.quote.domain, ...namesBody });
      setDone(r.message || `${r.domain} is yours. We're setting up its mailboxes.`);
      setQuote(null);
      await load();
    } catch (e) {
      const b = refusalBody(e);
      // The cheapest name changed since it was shown: show the new one to OK; nothing was bought.
      if (b && b.pick_changed && b.quote) setQuote((q) => (q ? { ...q, quote: b.quote as SendingQuote } : q));
      setQuoteError(refusalMessage(e));
    } finally {
      setBuying(false);
    }
  }

  async function search() {
    if (!query.trim()) return;
    setSearching(true);
    setPickMessage(null);
    try {
      setFound(await post<SearchAnswer>("/api/v1/sending-domain/search", { query: query.trim() }));
    } catch (e) {
      setPickMessage(refusalMessage(e));
    } finally {
      setSearching(false);
    }
  }

  async function choose(domain: string) {
    setPickMessage(null);
    setBuying(true);
    try {
      const r = await post<{ ok: boolean; domain: string; message: string | null }>("/api/v1/sending-domain/choose", { domain, ...namesBody });
      setDone(r.message || `${r.domain} is yours. We're setting up its mailboxes.`);
      setFound(null);
      await load();
    } catch (e) {
      setPickMessage(refusalMessage(e));
    } finally {
      setBuying(false);
    }
  }

  if (!state && !loadError) {
    return (
      <div className="mb-3 rounded border border-slate-200 p-4 text-sm text-slate-500 flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your sending domain…
      </div>
    );
  }

  const pickPrice = dollars(state?.pick_own?.monthly_cents ?? 500);

  return (
    <section className="mb-3 rounded border border-slate-200" data-tour="sending-domain-card" aria-label="Sending domain">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#EF6C33]" />
          <h2 className="text-sm font-semibold text-slate-900">Sending domain for Cold Emails</h2>
        </div>
        {state?.plan_label && (
          <span className="text-xs text-slate-500">
            {state.plan_label} plan: {state.mailbox_count} sending mailbox{state.mailbox_count === 1 ? "" : "es"}
          </span>
        )}
      </div>

      <div className="p-4 space-y-3 text-sm text-slate-700">
        <p className="text-slate-600">
          Your cold emails go out from a separate domain and its own mailboxes, never from your everyday
          address. Replies come to your inbox.
        </p>

        {loadError && <Notice tone="warn">{loadError}</Notice>}
        {state?.message && <Notice tone="info">{state.message}</Notice>}
        {done && <Notice tone="ok">{done}</Notice>}

        {/* Set up: the domain and each mailbox's day. */}
        {state?.domain && (
          <div className="rounded border border-slate-200" data-tour="sending-domain-ready">
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
              <div className="font-semibold text-slate-900">{state.domain.domain}</div>
              <div className="text-xs text-slate-600">{statusLabel(state.domain.status)}</div>
            </div>
            <div className="px-3 py-2 text-xs text-slate-600 space-y-1">
              {state.send_capacity != null && <div>Sends left today across your mailboxes: {state.send_capacity}.</div>}
            </div>
            {state.mailboxes.length > 0 && (
              <ul className="border-t border-slate-100">
                {state.mailboxes.map((m) => (
                  <li key={m.address} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 last:border-0">
                    <span className="flex items-center gap-2 text-slate-900"><Mail className="h-3.5 w-3.5 text-slate-400" />{m.address}</span>
                    <span className="text-xs text-slate-600">{mailboxLine(m)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Not set up yet: the domain we would buy and the one OK. */}
        {state && state.has_leads && !state.domain && !state.status_unknown && state.business_domain && (
          <div className="rounded border border-[#EF6C33]/40 bg-[#FFF6F0] p-3 space-y-2">
            {quoting && (
              <div className="flex items-center gap-2 text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Finding the best sending domain for {state.business_domain}…</div>
            )}
            {quote?.quote && (
              <>
                <div className="text-xs text-slate-500">We'll set up</div>
                <div className="text-base font-semibold text-slate-900">{quote.quote.domain}</div>
                {names.length > 0 && (
                  <div className="space-y-1" data-tour="sending-domain-mailboxes">
                    <div className="text-xs text-slate-500">Your sending mailboxes (change any of them)</div>
                    {names.map((n, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <input
                          value={n}
                          onChange={(e) => setNames((cur) => cur.map((x, j) => (j === i ? e.target.value.replace(/[^A-Za-z0-9._-]/g, "") : x)))}
                          aria-label={`Sending mailbox ${i + 1}`}
                          className="w-40 rounded border border-slate-300 px-2 py-1 text-sm bg-white"
                        />
                        <span className="text-sm text-slate-600">@{quote.quote!.domain}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={buy}
                    data-tour="sending-domain-ok"
                    disabled={buying || names.some((n) => !n.trim())}
                    title={`Sets up ${quote.quote.domain} and its mailboxes`}
                    className="text-sm px-3 py-1.5 rounded bg-[#EF6C33] text-white flex items-center gap-1 disabled:opacity-60"
                  >
                    {buying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    OK, set up {quote.quote.domain}
                  </button>
                </div>
              </>
            )}
            {quoteError && <Notice tone="warn">{quoteError}</Notice>}
            {quoteError && !quoting && (
              <button type="button" onClick={() => { setQuote(null); void fetchQuote(); }} className="text-xs px-2 py-1 rounded border border-slate-300 text-slate-600 hover:bg-white">
                Look again
              </button>
            )}
          </div>
        )}

        {/* Pick your own sending domain ($5 a month). */}
        {state?.has_leads && !state.domain && (
          <div className="rounded border border-slate-200">
            <button
              type="button"
              onClick={() => setPickOpen((v) => !v)}
              data-tour="sending-domain-pick"
              className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-slate-50"
              aria-expanded={pickOpen}
            >
              <span className="font-medium text-slate-900">Pick your own sending domain</span>
            </button>
            {pickOpen && (
              <div className="px-3 pb-3 space-y-2">
                <p className="text-xs text-slate-600">
                  Rather choose the name? Search for one; we show .com and .net names that are free to use.
                </p>
                <div className="flex gap-2">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") void search(); }}
                    placeholder="for example acmeplumbing"
                    aria-label="Sending domain name to search for"
                    className="flex-1 rounded border border-slate-300 px-2 py-1 text-sm"
                  />
                  <button type="button" onClick={search} disabled={searching || !query.trim()} className="text-sm px-3 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1 disabled:opacity-60">
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Search
                  </button>
                </div>
                {found && found.results.length === 0 && <div className="text-xs text-slate-600">Nothing available with that name. Try another one.</div>}
                {found && found.results.length > 0 && (
                  <ul className="rounded border border-slate-100">
                    {found.results.map((r) => (
                      <li key={r.domain} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 last:border-0">
                        <span className="font-medium text-slate-900">{r.domain}</span>
                        <button type="button" onClick={() => choose(r.domain)} disabled={buying} className="text-xs px-2 py-1 rounded border border-[#EF6C33] text-[#EF6C33] hover:bg-[#FFF6F0] disabled:opacity-60">
                          Use this one ({pickPrice} a month)
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {pickMessage && <Notice tone="warn">{pickMessage}</Notice>}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function Notice({ tone, children }: { tone: "ok" | "warn" | "info"; children: ReactNode }) {
  const cls = tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : tone === "warn" ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-slate-200 bg-slate-50 text-slate-700";
  return (
    <div className={`rounded border p-2 text-sm flex items-start gap-2 ${cls}`}>
      {tone === "warn" && <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />}
      {tone === "ok" && <Check className="h-4 w-4 mt-0.5 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}
