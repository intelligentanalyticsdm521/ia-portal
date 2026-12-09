// ClientHomePage (v2) - where a client's Consulting opens (approved client
// mockup, 17 Nov 2026, question C1: "Home: Needs you (reviews, files waiting,
// forms to fill in), What we're working on, Coming up"; C10: step dates, the
// target date and scheduled calls for the next 12 weeks). One read:
// oliver-api GET /consulting/client-home.
//
// Needs you is answerable right here: a review has the same Approve (asks once
// in place) and Request changes (always a note) as the request panel; a form
// opens its page to continue; a file opens Files.
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { Plus } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { useAgencyName, fillAgency } from "../../../lib/agencyName";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { comingWords, needLine, needPill, shortDate, timeWords, workingLine, type ClientHome } from "../../../lib/consultingClient";
import { PLATFORM_ACCENT } from "../../../config/productTheme";
import { ClientApproval } from "../../../components/consulting/v2/ClientApproval";
import { BookDiscoveryCard, ErrorCard, Loading, PageHeading } from "../../../components/consulting/v2/ClientBits";

export interface ClientConsultingOutlet { bookUrl?: string | null; refreshCounts?: () => void }

const PILL: Record<string, string> = { Review: "bg-violet-100 text-violet-800", Form: "bg-sky-100 text-sky-800", File: "bg-violet-100 text-violet-800" };

/** The two counts at the top scroll to their lists below. */
function jumpTo(e: { preventDefault: () => void }, id: string) {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function ClientHomePage() {
  const agencyName = useAgencyName();
  const outlet = useOutletContext<ClientConsultingOutlet | undefined>();
  const navigate = useNavigate();
  const { get, ready } = useOliverApi();
  const [home, setHome] = useState<ClientHome | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!ready) return;
    setError(null);
    try { setHome(await get<ClientHome>("/consulting/client-home")); }
    catch (e) { setError(apiErrorMessage(e)); }
    finally { setLoading(false); }
  }, [get, ready]);
  useEffect(() => { void load(); }, [load]);
  const changed = () => { void load(); outlet?.refreshCounts?.(); };

  if (loading) return <Loading what="your work" />;
  if (error || !home) return <ErrorCard what="your work" message={error || ""} onRetry={() => { setLoading(true); void load(); }} />;

  return (
    <div className="space-y-3">
      <PageHeading title={fillAgency("Your work with {agency}", agencyName)} sub="What needs you, what we're working on, and what's coming up.">
        <button type="button" onClick={() => navigate("/app/consulting/requests?new=1")} data-tour="consulting-home-new-request"
          className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold text-white" style={{ background: PLATFORM_ACCENT }}>
          <Plus className="h-3.5 w-3.5" /> New request
        </button>
      </PageHeading>

      {/* Codex rest r5 (consulting-needs-me): Needs you and Coming up as two counts with links, above the long lists. */}
      <div className="flex flex-wrap gap-2" data-consulting-home-counts>
        <a href="#consulting-needs-you" data-consulting-count="needs" onClick={(e) => jumpTo(e, "consulting-needs-you")}
          className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100">
          Needs you <span className="rounded-full bg-white px-2 py-0.5 text-[11px]">{home.needs_you.length}</span> <span aria-hidden>›</span>
        </a>
        <a href="#consulting-coming-up" data-consulting-count="coming" onClick={(e) => jumpTo(e, "consulting-coming-up")}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-900 hover:bg-cyan-100">
          Coming up <span className="rounded-full bg-white px-2 py-0.5 text-[11px]">{home.coming_up.length}</span> <span className="font-normal text-cyan-800">next 12 weeks</span> <span aria-hidden>›</span>
        </a>
      </div>

      <section id="consulting-needs-you" className="rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-3" data-tour="consulting-home-needs-you" data-parity="C9.25">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h3 className="text-sm font-bold text-slate-900">Needs you <span className="ml-1 rounded-full bg-amber-100 px-2 text-[11px] text-amber-800">{home.needs_you.length}</span></h3>
          <span className="text-[11px] text-slate-500">Answer here, or open it for the details</span>
        </div>
        {home.needs_you.length === 0 && <p className="mt-2 text-xs text-slate-500">Nothing needs you right now.</p>}
        <div className="mt-1 divide-y divide-slate-100">
          {home.needs_you.map((n) => {
            const pill = needPill(n.kind);
            return (
              <div key={`${n.kind}-${n.id}`} className="flex flex-col gap-1.5 py-2 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div><span className={`mr-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${PILL[pill]}`}>{pill}</span> <b className="text-sm text-slate-900">{n.title}</b></div>
                  <div className="text-[11px] text-slate-500">{needLine(n)}</div>
                </div>
                {n.kind === "review" && (
                  <div className="flex flex-wrap items-start gap-2">
                    <ClientApproval size="sm" target={{ kind: "request", id: n.id, title: n.title }} allowMarkup onDone={changed} />
                    <Link to={`/app/consulting/requests?open=${encodeURIComponent(n.id)}`} className="px-1 py-1 text-[11px] font-semibold" style={{ color: PLATFORM_ACCENT }}>Open ›</Link>
                  </div>
                )}
                {n.kind === "form" && <Link to={`/app/consulting/intake/${encodeURIComponent(n.id)}`} data-tour="consulting-home-form" className="text-xs font-semibold" style={{ color: PLATFORM_ACCENT }}>Continue ›</Link>}
                {n.kind === "file" && <Link to="/app/consulting/files?state=waiting" className="text-xs font-semibold" style={{ color: PLATFORM_ACCENT }}>Review ›</Link>}
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 border-l-4 bg-white p-3" style={{ borderLeftColor: PLATFORM_ACCENT }} data-tour="consulting-home-working">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">What we&apos;re working on</h3>
            <Link to="/app/consulting/requests" className="text-[11px] font-semibold" style={{ color: PLATFORM_ACCENT }}>See all requests ›</Link>
          </div>
          {home.working_on.length === 0 && <p className="mt-2 text-xs text-slate-500">Nothing in progress right now.</p>}
          <div className="mt-1 divide-y divide-slate-100">
            {home.working_on.map((w) => (
              <Link key={w.id} to={`/app/consulting/requests?open=${encodeURIComponent(w.id)}`} className="flex items-center justify-between gap-2 py-2 hover:bg-slate-50">
                <span className="min-w-0">
                  <b className="block truncate text-sm text-slate-900">{w.title}</b>
                  <span className="text-[11px] text-slate-500">{w.project_name || "Your request"} · {workingLine(w.stage)}</span>
                </span>
                <span className="text-slate-400">›</span>
              </Link>
            ))}
          </div>
        </section>

        <section id="consulting-coming-up" className="rounded-xl border border-slate-200 border-l-4 border-l-cyan-500 bg-white p-3" data-tour="consulting-home-coming-up" data-parity="C11.7">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Coming up</h3>
            <span className="text-[11px] text-slate-500">Next 12 weeks</span>
          </div>
          {home.coming_up.length === 0 && <p className="mt-2 text-xs text-slate-500">Nothing scheduled in the next 12 weeks. None of your open requests has a date yet: when your agency books a call or sets a project date it shows here, and anything waiting on you shows under Needs you. See all requests shows where each request stands.</p>}
          <div className="mt-1 divide-y divide-slate-100">
            {home.coming_up.map((c, i) => {
              const w = comingWords(c);
              const body = (
                <>
                  <span className="min-w-0">
                    <b className="text-sm text-slate-900">{w.title}</b>{c.kind === "call" && <span className="ml-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">call</span>}
                    {w.line && <span className="block text-[11px] text-slate-500">{w.line}</span>}
                  </span>
                  <span className="whitespace-nowrap text-right text-xs text-slate-700">{shortDate(c.at)}{c.kind === "call" && <span className="block text-[11px] text-slate-500">{timeWords(c.at)}</span>}</span>
                </>
              );
              return c.project_id
                ? <Link key={i} to={`/app/consulting/projects/${encodeURIComponent(c.project_id)}`} className="flex items-center justify-between gap-2 py-2 hover:bg-slate-50">{body}</Link>
                : <div key={i} className="flex items-center justify-between gap-2 py-2">{body}</div>;
            })}
          </div>
        </section>
      </div>

      <BookDiscoveryCard bookUrl={outlet?.bookUrl} variant="home" />
    </div>
  );
}

export default ClientHomePage;
