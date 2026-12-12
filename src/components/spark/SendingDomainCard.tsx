// SendingDomainCard — "Sending domain for Cold Emails" on Settings -> SPARK -> Senders.
//
// 28 Oct 2026, Brandon's approved mockup (cold_email_sending_domain_card_v1):
// "Cold Emails", not "Lead Gen"; no prices and no free-email line; the button
// reads "OK, set up <domain>"; the sending mailboxes are suggested from the
// owner's name and the owner can change any of them; "Pick your own" results
// say only "Use this one ($5.00 a month)".
//
// 17 Nov 2026, Brandon's approved mockup (knowledge-base/walks/
// MOCKUP_COLD_SENDER_CARD_2026-11-17.html, states A to L; scope
// SCOPE_COLD_SENDER_DO_IT_IN_THE_PORTAL_2026-11-17). Brandon: "unacceptable. I
// need to be able to do the process ... we need a retry button or an open
// support ticket if there continues to be an issue." Once a domain exists the
// one status sentence is gone. In its place:
//   - FIVE STEPS, each done / being worked on / waiting / a problem, who it
//     waits on (our team, or you) and since when (lib/sendingDomain.ts cardView
//     writes the words; arion-api lib/coldSenderSteps.js says what is true);
//   - "Check again now" / "Try again now" on every waiting or problem step. It
//     runs the server's check for this one business and can never buy;
//   - a step stuck past its limit shows the support ticket our software opened,
//     with "See the ticket";
//   - the reply confirmation email is the owner's step, with "Send them again";
//   - when the status cannot be read the card says so, with "Check again";
//   - a setup our side could not start says its ticket number, with "Try again";
//   - a stopped setup says so and never offers a second domain.
// Brandon's caveat on the approval, "as long as you can keep it as the select
// the mailbox names": when buying Leads started the setup, the card asks for the
// mailbox names (the suggestions prefilled, each editable, ONE confirm) and no
// mailbox is made until the owner has confirmed them.
//
// Every Lead Gen business sends its cold email from its own sending domain and
// mailboxes, never from its everyday address (Brandon 27 Oct 2026; scope
// SCOPE_LEADGEN_SENDING_DOMAINS_AND_MAILBOXES_2026-10-27; LUMEN
// routes/coldSendingDomain.js). Before one is set up the card shows the domain
// we would set up and the mailboxes the plan comes with, and ONE "OK, set up"
// button for exactly that domain. "Pick your own sending domain" ($5 a month)
// searches the same way.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Globe, Mail, Loader2, Search, Check, AlertTriangle } from "lucide-react";
import { brandColor } from "../../config/brand";
import { useSparkApi } from "../../hooks/useSparkApi";
import {
  type SendingDomainState, type SendingQuote, type FreeEmail, type StepMark, type CardButton, type SendingMailbox,
  dollars, cardView, mailboxLine, mailboxPausedWords, refusalBody, refusalMessage,
  STATUS_UNKNOWN_WORDS, NAMES_HEADING, NAMES_BUTTON, TICKET_ROUTE, announceSendingDomainChanged,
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

/** The two calls the card makes (the SPARK API in the app; a fake in the tests). */
export interface SendingDomainApi {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  ready: boolean;
}

export function SendingDomainCard({ onState }: { onState?: (s: SendingDomainState | null) => void } = {}) {
  const api = useSparkApi();
  return <SendingDomainCardView api={api} onState={onState} />;
}

const cleanName = (v: string) => v.replace(/[^A-Za-z0-9._-]/g, "");

export function SendingDomainCardView({ api, now, onState }: { api: SendingDomainApi; now?: () => Date; onState?: (s: SendingDomainState | null) => void }) {
  const { get, post, ready } = api;
  const [state, setState] = useState<SendingDomainState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [quote, setQuote] = useState<QuoteAnswer | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  // A failure on our side (the server opened a ticket, or is telling our team): the owner may try again.
  const [ourSide, setOurSide] = useState(false);
  const [buying, setBuying] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<SearchAnswer | null>(null);
  const [pickMessage, setPickMessage] = useState<string | null>(null);
  // What the last press of a button answered (beside the buttons).
  const [busy, setBusy] = useState<CardButton["id"] | "names" | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  // The sending mailbox names (the part before the @): suggested from the
  // owner's name; the owner can change any of them.
  const [names, setNames] = useState<string[]>([]);
  const [namesError, setNamesError] = useState<string | null>(null);
  useEffect(() => {
    if (quote?.mailboxes?.length) setNames(quote.mailboxes.map((m) => String(m).split("@")[0]));
  }, [quote]);
  // An automatic setup (Leads started it): the names to confirm, prefilled with the suggestions.
  const askNames = !!state?.domain && !!state.setup?.names_pending && !state.setup?.stopped;
  const suggested = (state?.setup?.planned_names || []).join("|");
  useEffect(() => {
    if (askNames && suggested) setNames(suggested.split("|"));
  }, [askNames, suggested]);
  const namesBody = names.length ? { mailbox_names: names.map((n) => n.trim().toLowerCase()) } : {};

  // What the last read said ("status|setup state"): when a later read differs, the page is told (the Lead Journey box).
  const lastSeen = useRef<string | null>(null);
  const load = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const next = await get<SendingDomainState>("/api/v1/sending-domain");
      setState(next);
      // The Senders header names this domain too (PBP-46, 28 Nov 2026).
      onState?.(next);
      const seen = `${next?.domain?.status ?? "none"}|${next?.setup?.state ?? ""}|${next?.status_unknown ? 1 : 0}`;
      if (lastSeen.current !== null && lastSeen.current !== seen) announceSendingDomainChanged();
      lastSeen.current = seen;
    } catch (e) {
      setLoadError(refusalMessage(e, "We couldn't load your sending domain just now. Try again in a minute."));
    } finally {
      setLoading(false);
    }
  }, [get]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const fetchQuote = useCallback(async () => {
    setQuoting(true);
    setQuoteError(null);
    setOurSide(false);
    try {
      setQuote(await post<QuoteAnswer>("/api/v1/sending-domain/quote", {}));
    } catch (e) {
      setQuoteError(refusalMessage(e));
    } finally {
      setQuoting(false);
    }
  }, [post]);

  // No sending domain yet: find the one we would set up straight away (it buys nothing).
  useEffect(() => {
    if (state && state.has_leads && !state.domain && !state.status_unknown && state.business_domain && !quote && !quoting && !quoteError) void fetchQuote();
  }, [state, quote, quoting, quoteError, fetchQuote]);

  async function buy() {
    if (!quote?.quote) return;
    setBuying(true);
    setQuoteError(null);
    setOurSide(false);
    try {
      await post<{ ok: boolean; domain: string }>("/api/v1/sending-domain/confirm", { domain: quote.quote.domain, ...namesBody });
      setQuote(null);
      await load();
    } catch (e) {
      const b = refusalBody(e);
      // The cheapest name changed since it was shown: show the new one to OK; nothing was bought.
      if (b && b.pick_changed && b.quote) setQuote((q) => (q ? { ...q, quote: b.quote as SendingQuote } : q));
      setOurSide(!!(b && b.our_side));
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
      await post<{ ok: boolean; domain: string }>("/api/v1/sending-domain/choose", { domain, ...namesBody });
      setFound(null);
      await load();
    } catch (e) {
      setPickMessage(refusalMessage(e));
    } finally {
      setBuying(false);
    }
  }

  // "Check again now" / "Try again now": the server checks this one business. It can never buy.
  async function retry() {
    setBusy("retry");
    setSaid(null);
    try {
      const r = await post<{ ok: boolean; message: string | null }>("/api/v1/sending-domain/retry", {});
      await load();
      setSaid(r.message || null);
    } catch (e) {
      setSaid(refusalMessage(e, "We couldn't check just now. Nothing was changed. Try again in a minute."));
    } finally {
      setBusy(null);
    }
  }

  // "Send them again": the reply confirmation emails, one for each sending mailbox.
  async function resend() {
    setBusy("resend");
    setSaid(null);
    try {
      const r = await post<{ ok: boolean; message: string | null }>("/api/v1/sending-domain/resend-confirmation", {});
      setSaid(r.message || null);
      // The step says when they were sent: read the card again so it shows this send, not the first (19 Nov 2026).
      if (r.ok) await load();
    } catch (e) {
      setSaid(refusalMessage(e, "We couldn't send them just now. Try again in a minute."));
    } finally {
      setBusy(null);
    }
  }

  // The owner's mailbox names, confirmed once. Nothing is bought; the mailboxes are made with these.
  async function confirmNames() {
    setBusy("names");
    setNamesError(null);
    try {
      await post<{ ok: boolean }>("/api/v1/sending-domain/mailbox-names", namesBody);
      await load();
    } catch (e) {
      setNamesError(refusalMessage(e, "We couldn't save those names just now. Nothing was changed. Try again in a minute."));
    } finally {
      setBusy(null);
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
  const view = cardView(state, now ? now() : new Date());
  const domain = state?.domain?.domain || "";
  const unknown = !!state?.status_unknown && !state.domain;

  const nameInputs = (atDomain: string) => (
    <div className="space-y-1" data-tour="sending-domain-mailboxes">
      <div className="text-xs text-slate-500">{NAMES_HEADING}</div>
      {names.map((n, i) => (
        <div key={i} className="flex items-center gap-1">
          <input
            value={n}
            onChange={(e) => setNames((cur) => cur.map((x, j) => (j === i ? cleanName(e.target.value) : x)))}
            aria-label={`Sending mailbox ${i + 1}`}
            className="w-40 rounded border border-slate-300 px-2 py-1 text-sm bg-white"
          />
          <span className="text-sm text-slate-600">@{atDomain}</span>
        </div>
      ))}
    </div>
  );

  return (
    <section className="mb-3 rounded border border-slate-200" data-tour="sending-domain-card" aria-label="Sending domain">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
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

        {/* J. The status cannot be read right now. */}
        {unknown && (
          <>
            <Notice tone="warn" tour="sending-domain-unknown">{STATUS_UNKNOWN_WORDS}</Notice>
            <div>
              <button type="button" onClick={() => void load()} disabled={loading} className={BTN_SEC}>
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Check again
              </button>
            </div>
          </>
        )}

        {/* The notice above the steps: the Leads plan started it (A), taking longer than it should (E), setup stopped (I). */}
        {view?.note && (
          <Notice tone={view.note.tone} tour="sending-domain-note">
            {view.note.lead && <b>{view.note.lead} </b>}{view.note.text}
          </Notice>
        )}

        {/* The owner's mailbox names for a setup the Leads plan started: suggested, editable, one confirm. */}
        {view && askNames && names.length > 0 && (
          <div className="rounded border border-[#EF6C33]/40 bg-[#FFF6F0] p-3 space-y-2" data-tour="sending-domain-names">
            {nameInputs(domain)}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => void confirmNames()}
                disabled={busy === "names" || names.some((n) => !n.trim())}
                title="Your sending mailboxes are made with these names"
                className={BTN}
              >
                {busy === "names" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {NAMES_BUTTON}
              </button>
            </div>
            {namesError && <Notice tone="warn">{namesError}</Notice>}
          </div>
        )}

        {/* A domain exists: where its setup is. */}
        {view && state?.domain && (
          <div className="rounded border border-slate-200" data-tour="sending-domain-ready">
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 last:border-0">
              <div className="font-semibold text-slate-900">{domain}</div>
              <div className={`text-xs ${TONE[view.headline.tone]}`} data-tour="sending-domain-headline">{view.headline.text}</div>
            </div>
            {view.finishedLine && (
              <div className="px-3 py-2 text-xs text-slate-500 border-b border-slate-100 last:border-0">{view.finishedLine}</div>
            )}
            {/* H. Finished: each mailbox's day, in the same box. */}
            {view.finishedLine !== null && state.mailboxes.map((m) => <MailboxRow key={m.address} m={m} />)}
            {view.lines.length > 0 && (
              <ol className="list-none m-0 p-0" data-tour="sending-domain-steps">
                {view.lines.map((l) => (
                  <li key={l.n} className="grid grid-cols-[20px_1fr] gap-2.5 px-3 py-[9px] border-b border-slate-100 last:border-0" data-step={l.n} data-mark={l.mark}>
                    <Mark mark={l.mark} />
                    <div>
                      <div className={l.mark === "todo" ? "text-slate-400" : "text-slate-900 font-medium"}>
                        {l.title}
                        {l.who && <span className={`inline-block text-[11px] font-semibold rounded-full px-2 py-px ml-1.5 align-[1px] ${l.who === "Waiting on you" ? "bg-[#FFF6F0] text-orange-700 border border-[#EF6C33]/40" : "bg-slate-100 text-slate-700"}`}>{l.who}</span>}
                      </div>
                      {l.detail && <div className={`text-xs mt-px ${l.mark === "todo" ? "text-slate-400" : "text-slate-600"}`}>{l.detail}</div>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {(view.buttons.length > 0 || view.checked) && (
              <div className={`px-3 py-2.5 flex flex-wrap items-center gap-2 ${view.lines.length > 0 ? "border-t border-slate-100" : ""}`}>
                {view.buttons.map((b) => (b.id === "ticket" ? (
                  <Link key={b.id} to={TICKET_ROUTE} className={b.primary ? BTN : BTN_SEC} data-tour="sending-domain-ticket">{b.label}</Link>
                ) : b.id === "resend" ? (
                  <button key={b.id} type="button" onClick={() => void resend()} disabled={busy !== null} data-tour="sending-domain-resend"
                    title="Sends the confirmation emails to your inbox again" className={b.primary ? BTN : BTN_SEC}>
                    {busy === b.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{b.label}
                  </button>
                ) : (
                  <button key={b.id} type="button" onClick={() => void retry()} disabled={busy !== null} data-tour="sending-domain-retry"
                    title="Checks your sending domain's setup now. It never buys anything." className={b.primary ? BTN : BTN_SEC}>
                    {busy === b.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{b.label}
                  </button>
                )))}
                {(said || view.checked) && <span className="text-xs text-slate-500" role="status">{said || view.checked}</span>}
              </div>
            )}
          </div>
        )}

        {/* G. Sending, with the owner's click left: sends left today and each mailbox's day, in their own box. */}
        {view?.showMailboxes && view.finishedLine === null && state && (state.mailboxes.length > 0 || state.send_capacity != null) && (
          <div className="rounded border border-slate-200" data-tour="sending-domain-mailbox-days">
            {state.send_capacity != null && (
              <div className="px-3 py-2 text-xs text-slate-500 border-b border-slate-100 last:border-0">Sends left today across your mailboxes: {state.send_capacity}.</div>
            )}
            {state.mailboxes.map((m) => <MailboxRow key={m.address} m={m} />)}
          </div>
        )}

        {/* Not set up yet: the domain we would set up and the one OK. */}
        {state && state.has_leads && !state.domain && !state.status_unknown && state.business_domain && (
          <div className="rounded border border-[#EF6C33]/40 bg-[#FFF6F0] p-3 space-y-2" data-tour="sending-domain-quote">
            {quoting && (
              <div className="flex items-center gap-2 text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Finding the best sending domain for {state.business_domain}…</div>
            )}
            {quote?.quote && (
              <>
                <div className="text-xs text-slate-500">We'll set up</div>
                <div className="text-base font-semibold text-slate-900">{quote.quote.domain}</div>
                {/* K. Our side could not start it: the ticket's number and Try again (the names typed are kept). */}
                {ourSide && quoteError ? (
                  <>
                    <Notice tone="warn" tour="sending-domain-our-side">{quoteError}</Notice>
                    <div>
                      <button type="button" onClick={buy} disabled={buying} data-tour="sending-domain-ok" className={BTN}>
                        {buying && <Loader2 className="h-4 w-4 animate-spin" />}Try again
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {names.length > 0 && nameInputs(quote.quote.domain)}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={buy}
                        data-tour="sending-domain-ok"
                        disabled={buying || names.some((n) => !n.trim())}
                        title={`Sets up ${quote.quote.domain} and its mailboxes`}
                        className={BTN}
                      >
                        {buying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        OK, set up {quote.quote.domain}
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
            {quoteError && !ourSide && <Notice tone="warn">{quoteError}</Notice>}
            {quoteError && !ourSide && !quoting && (
              <button type="button" onClick={() => { setQuote(null); void fetchQuote(); }} className="text-xs px-2 py-1 rounded border border-slate-300 text-slate-600 hover:bg-white">
                Look again
              </button>
            )}
          </div>
        )}

        {/* Pick your own sending domain ($5 a month). */}
        {state?.has_leads && !state.domain && !state.status_unknown && (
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
                    placeholder="for example yourbusiness"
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

/** One sending mailbox and its day ("Day 2 of warming up: 3 of 25 sent today"), or Paused with why and what to do. */
function MailboxRow({ m }: { m: SendingMailbox }) {
  const paused = mailboxPausedWords(m);
  return (
    <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 last:border-0" data-mailbox={m.address} data-mailbox-status={m.status || "active"}>
      <span className="flex items-center gap-2 text-slate-900"><Mail className="h-3.5 w-3.5 text-slate-400" />{m.address}</span>
      <span className={paused ? "text-xs font-semibold text-amber-800" : "text-xs text-slate-600"}>{mailboxLine(m)}</span>
      {paused && <p className="basis-full text-xs text-amber-800" data-mailbox-paused>{paused}</p>}
    </div>
  );
}

const BTN = "text-[13px] px-3 py-1.5 rounded bg-[#EF6C33] text-white border border-[#EF6C33] inline-flex items-center gap-1 disabled:opacity-60";
const BTN_SEC = "text-[13px] px-3 py-1.5 rounded bg-white text-slate-600 border border-slate-300 hover:bg-slate-50 inline-flex items-center gap-1 disabled:opacity-60";
const TONE: Record<"plain" | "ok" | "warn" | "bad", string> = {
  plain: "text-slate-600",
  ok: "text-emerald-700 font-semibold",
  warn: "text-amber-800 font-semibold",
  bad: "text-red-700 font-semibold",
};

/** A step's mark, drawn as in the approved mockup: done, being worked on, waiting, a problem, stopped, not started. */
function Mark({ mark }: { mark: StepMark }) {
  const cls = `h-[18px] w-[18px] mt-px shrink-0${mark === "work" ? " animate-spin motion-reduce:animate-none" : ""}`;
  const label = { done: "Done", work: "Being worked on", wait: "Waiting", prob: "A problem", stop: "Stopped", todo: "Not started" }[mark];
  return (
    <svg viewBox="0 0 20 20" className={cls} role="img" aria-label={label}>
      {mark === "done" && (<><circle cx="10" cy="10" r="9" fill="#10b981" /><path d="M5.8 10.4l2.7 2.7 5.7-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>)}
      {mark === "work" && (<><circle cx="10" cy="10" r="8" fill="none" stroke="#fed7aa" strokeWidth="2.5" /><path d="M10 2a8 8 0 0 1 8 8" fill="none" stroke={brandColor("#EF6C33")} strokeWidth="2.5" strokeLinecap="round" /></>)}
      {mark === "wait" && (<><circle cx="10" cy="10" r="8.5" fill="#fff" stroke="#64748b" strokeWidth="1.6" /><path d="M10 5.5V10l3 2" fill="none" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" /></>)}
      {mark === "prob" && (<><path d="M10 2.2 18.6 17H1.4z" fill="#f59e0b" /><path d="M10 7.5v4.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /><circle cx="10" cy="14.5" r="1" fill="#fff" /></>)}
      {mark === "stop" && (<><circle cx="10" cy="10" r="9" fill="#dc2626" /><path d="M6.6 6.6l6.8 6.8M13.4 6.6l-6.8 6.8" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></>)}
      {mark === "todo" && <circle cx="10" cy="10" r="8.5" fill="#fff" stroke="#cbd5e1" strokeWidth="1.6" />}
    </svg>
  );
}

function Notice({ tone, children, tour }: { tone: "ok" | "warn" | "info" | "bad"; children: ReactNode; tour?: string }) {
  const cls = tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : tone === "warn" ? "border-amber-200 bg-amber-50 text-amber-800"
      : tone === "bad" ? "border-red-200 bg-red-50 text-red-800"
        : "border-slate-200 bg-slate-50 text-slate-700";
  return (
    <div className={`rounded border p-2 text-sm flex items-start gap-2 ${cls}`} data-tour={tour} role={tone === "warn" || tone === "bad" ? "alert" : undefined}>
      {tone === "warn" && <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />}
      {tone === "ok" && <Check className="h-4 w-4 mt-0.5 shrink-0" />}
      {tone === "bad" && <Mark mark="stop" />}
      <span>{children}</span>
    </div>
  );
}
