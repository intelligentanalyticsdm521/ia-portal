// ClientRequestsPage (v2) - Consulting > Requests for a client (approved client
// mockup, 17 Nov 2026; questions C2, C3, C4). Board in the client's stage names
// with a List toggle (List is the default on phones), the Active / All /
// Completed / Canceled filter, search, "+ New request" inline, and a request
// opening in a panel above the board. Replaces ClientConsultingServiceRequestsPage
// behind VITE_CONSULTING_CLIENT_V2; every old row is kept (scope C5, 28 rows).
//
// ?new=1 opens the New request panel (Home's button, FeatureLocked's "Ask a
// question"); ?open=<id> opens that request (Home's "Open").
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageCircle, Plus, X } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { defaultRequestView, matchesSearch, requestShown, type RequestFilter } from "../../../lib/consultingClient";
import { PLATFORM_ACCENT } from "../../../config/productTheme";
import { ClientRequestPanel, type ClientRequest } from "../../../components/consulting/v2/ClientRequestPanel";
import { ClientRequestsBoard } from "../../../components/consulting/v2/ClientRequestsBoard";
import { Empty, Loading, PageHeading } from "../../../components/consulting/v2/ClientBits";

export function NewRequestPanel({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { post } = useOliverApi();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!title.trim()) { setError("Title is required."); return; }
    setBusy(true); setError(null);
    try {
      // Lands as Submitted (New, not reviewed): nothing is scheduled until the agency looks at it.
      await post("/consulting/requests", { title: title.trim(), description: description.trim() || undefined });
      onCreated();
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally { setBusy(false); }
  }

  return (
    <section className="space-y-3 rounded-xl border-2 bg-white p-4" style={{ borderColor: PLATFORM_ACCENT }} data-tour="consulting-new-request" data-parity="C5.3 C5.19 C5.20 C5.21 C5.22 C5.23 C5.24">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900">Tell us what you need</h3>
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"><X className="h-3.5 w-3.5" /> Close</button>
      </div>
      <p className="text-xs text-slate-500">We&apos;ll review it and get it moving.</p>
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-700">{error}</div>}
      <label className="block text-xs font-semibold text-slate-600">Title
        <input data-tour="consulting-new-request-title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus
          placeholder="e.g. New social-media headers for spring launch"
          className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm font-normal" />
      </label>
      <label className="block text-xs font-semibold text-slate-600">What do you need? (optional but helpful)
        <textarea data-tour="consulting-new-request-details" value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
          placeholder="Include sizes, deadlines, brand notes, links to reference, anything we should know."
          className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm font-normal" />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={busy} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">Cancel</button>
        <button type="button" data-tour="consulting-new-request-submit" onClick={submit} disabled={busy || !title.trim()}
          className="rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" style={{ background: PLATFORM_ACCENT }}>
          {busy ? "Submitting…" : "Submit request"}
        </button>
      </div>
    </section>
  );
}

export function ClientRequestsPage() {
  const { get, ready } = useOliverApi();
  const [params, setParams] = useSearchParams();
  const [requests, setRequests] = useState<ClientRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<RequestFilter>("active");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"board" | "list">(() => defaultRequestView(typeof window === "undefined" ? 1200 : window.innerWidth));
  const [showNew, setShowNew] = useState(params.get("new") === "1");
  const [openId, setOpenId] = useState<string | null>(params.get("open"));

  const load = useCallback(async () => {
    if (!ready) return;
    setError(null);
    try {
      const rows = await get<ClientRequest[]>("/consulting/requests"); // parity: C5.7
      setRequests(Array.isArray(rows) ? rows : []);
    } catch (e) {
      setError(apiErrorMessage(e));
      setRequests([]);
    } finally { setLoading(false); }
  }, [get, ready]);
  useEffect(() => { void load(); }, [load]);

  // A link that opened a request or the New panel: the address forgets it, the page keeps it.
  useEffect(() => {
    if (params.get("new") || params.get("open")) {
      const next = new URLSearchParams(params);
      next.delete("new"); next.delete("open");
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const shown = useMemo(
    () => requests.filter((r) => requestShown(r.stage, filter) && matchesSearch(q, r.title, r.description, r.project_name, r.milestone_name)),
    [requests, filter, q],
  );
  const open = requests.find((r) => r.id.toUpperCase() === String(openId || "").toUpperCase()) || null;

  return (
    <div className="space-y-3">
      <PageHeading title="Your requests" sub="Open requests we're working on for you, plus completed ones for the record.">
        <button type="button" data-tour="consulting-new-request-button" onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold text-white" style={{ background: PLATFORM_ACCENT }} data-parity="C5.1 C5.3">
          <Plus className="h-3.5 w-3.5" /> New request
        </button>
      </PageHeading>

      {showNew && <NewRequestPanel onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); void load(); }} />}

      <div className="flex flex-col gap-2 md:flex-row md:items-center" data-tour="consulting-requests-toolbar">
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300 bg-white" role="group" aria-label="View">
          {(["board", "list"] as const).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
              className={`flex-1 px-3 py-1.5 text-xs font-semibold ${view === v ? "text-white" : "text-slate-700"}`} style={view === v ? { background: PLATFORM_ACCENT } : undefined}>
              {v === "board" ? "Board" : "List"}
            </button>
          ))}
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value as RequestFilter)} aria-label="Show"
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700 md:max-w-[220px]" data-parity="C5.2">
          <option value="active">Active</option>
          <option value="all">All</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Canceled</option>
        </select>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your requests"
          className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs" data-tour="consulting-requests-search" />
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700" data-parity="C5.4">{error}</div>}

      {open && <ClientRequestPanel key={open.id} request={open} onClose={() => setOpenId(null)} onChanged={() => void load()} />}

      {loading ? <Loading what="your requests" parity="C5.5" /> : shown.length === 0 ? (
        <Empty parity="C5.6" icon={<MessageCircle className="h-8 w-8" />} title={requests.length === 0 ? "No requests yet." : `No ${filter === "cancelled" ? "canceled" : filter} requests.`}>
          {requests.length === 0
            ? <>Need a design, copy edit, or a quick consulting question? Press <strong>New request</strong> to file one: we&apos;ll pick it up and keep you posted here.</>
            : <>Switch the filter above to see other requests.</>}
        </Empty>
      ) : (
        <ClientRequestsBoard requests={shown} view={view} selectedId={openId} onOpen={(r) => setOpenId(r.id)} onChanged={() => void load()} />
      )}
    </div>
  );
}

export default ClientRequestsPage;
