// OneTimeLeadsCard — add one-time leads to a client, from the consulting side
// (Consulting > Clients > the client's workspace). Each addition is good for
// 12 months and is used after the client's monthly leads (21 Oct 2026); it
// never resets or drops at the monthly reset.
//
// Brandon, 20 Oct 2026: "I'm doing a one-time lead generation for them, ~250
// extra leads ... it should update their monthly leads balance to 300 (their
// 50 a month plus the one-time 250)."
//
// LUMEN: GET/POST /leadgen/one-time-leads and DELETE /leadgen/one-time-leads/:id
// (IA's own business context, the client named by tenant_id; migrations 202, 204).
// A paid OLIVER invoice line for a "Leads top-up" product, or the client's own
// one-time leads checkout, adds them by itself; this card is the hand-made way
// and the list of all three.
import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Sparkles } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { type LeadGenCredits, type OneTimeLeadsGrant, dateWords, leadsBucketLines } from "../../lib/leadgenBilling";
import { useAgencyName, fillAgency } from "../../lib/agencyName";

interface ListResp { data: { grants: OneTimeLeadsGrant[]; credits: LeadGenCredits } }

const SOURCE_WORDS: Record<string, string> = {
  oliver_invoice: "From a paid invoice",
  oliver_checkout: "Bought by the client",
};

export function OneTimeLeadsCard({ tenantId, businessName }: { tenantId: string; businessName: string }) {
  const agencyName = useAgencyName(); // the agency serving this business, from data (lib/agencyName.ts)
  const { get, post, del, ready } = useSparkApi();
  const [grants, setGrants] = useState<OneTimeLeadsGrant[]>([]);
  const [credits, setCredits] = useState<LeadGenCredits | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [leads, setLeads] = useState("250");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await get<ListResp>(`/api/v1/leadgen/one-time-leads?tenant_id=${encodeURIComponent(tenantId)}`);
      setGrants(r?.data?.grants || []);
      setCredits(r?.data?.credits || null);
      setLoadErr(null);
    } catch (e) {
      setLoadErr((e as Error).message || "One-time leads could not be read.");
    }
  }, [get, tenantId]);

  useEffect(() => { if (ready && tenantId) void load(); }, [ready, tenantId, load]);

  async function add() {
    setBusy(true); setMsg(null);
    try {
      await post(`/api/v1/leadgen/one-time-leads`, { tenant_id: tenantId, leads: Number(leads), reason });
      setMsg({ tone: "ok", text: `Added ${Number(leads).toLocaleString()} one-time leads for ${businessName}.` });
      setReason("");
      await load();
    } catch (e) {
      setMsg({ tone: "bad", text: (e as Error).message || "The leads could not be added." });
    } finally { setBusy(false); }
  }

  async function switchOff(g: OneTimeLeadsGrant) {
    setBusy(true); setMsg(null);
    try {
      await del(`/api/v1/leadgen/one-time-leads/${encodeURIComponent(g.grant_id)}?tenant_id=${encodeURIComponent(tenantId)}`);
      setMsg({ tone: "ok", text: `Switched off ${g.leads.toLocaleString()} one-time leads. Leads already used stay used.` });
      await load();
    } catch (e) {
      setMsg({ tone: "bad", text: (e as Error).message || "Those leads could not be switched off." });
    } finally { setBusy(false); }
  }

  const lines = leadsBucketLines(credits);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="one-time-leads-card">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="h-4 w-4 text-emerald-600" />
        <div className="text-sm font-semibold text-slate-800">One-time leads</div>
      </div>
      <p className="text-xs text-slate-500 mb-3">
        Adds extra leads for {businessName} on top of their plan, good for 12 months. They are used after the monthly leads and
        never reset at the start of a month. A paid invoice line for a &quot;Leads top-up&quot; product, or their own one-time leads
        checkout, adds them by itself.
      </p>

      {credits && (
        <div className="mb-3 text-sm text-slate-700">
          <span className="font-semibold tabular-nums">{Number(credits.remaining).toLocaleString()}</span> of{" "}
          <span className="tabular-nums">{Number(credits.included).toLocaleString()}</span> leads left.
          {lines.map((l) => <div key={l} className="text-xs text-emerald-700 mt-0.5">{l}</div>)}
        </div>
      )}
      {loadErr && <div className="mb-3 text-xs text-rose-700">{loadErr}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] gap-2 mb-2">
        <label className="text-xs text-slate-600">Leads
          <input type="number" min={1} max={5000} value={leads} onChange={(e) => setLeads(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm" aria-label="Number of one-time leads" />
        </label>
        <label className="text-xs text-slate-600">Why (the client sees this)
          <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="One-time lead generation"
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm" aria-label="Why these leads are added" />
        </label>
      </div>
      <button type="button" onClick={add} disabled={busy || !reason.trim() || !(Number(leads) > 0)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add leads
      </button>
      {msg && <div className={`mt-2 text-xs ${msg.tone === "ok" ? "text-emerald-700" : "text-rose-700"}`}>{msg.text}</div>}

      {grants.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
          {grants.map((g) => (
            <li key={g.grant_id} className="py-2 flex items-center justify-between gap-3 text-sm">
              <div className={g.revoked_at ? "text-slate-400 line-through" : "text-slate-700"}>
                <span className="font-semibold tabular-nums">{Number(g.remaining ?? g.leads).toLocaleString()}</span> of {g.leads.toLocaleString()} left — {g.reason}
                <div className="text-[11px] text-slate-400">
                  {SOURCE_WORDS[g.source] || `Added by ${g.granted_by_name || fillAgency("the {agency} team", agencyName)}`} · expires {dateWords(g.expires_at, true)}
                  {g.revoked_at ? " · switched off" : ""}
                </div>
              </div>
              {!g.revoked_at && (
                <button type="button" onClick={() => switchOff(g)} disabled={busy}
                  className="text-xs text-slate-500 underline hover:text-rose-700 disabled:opacity-50">Switch off</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default OneTimeLeadsCard;
