// ClientProjectsPage (v2) - Consulting > Projects for a client (approved client
// mockup, 17 Nov 2026). Cards with "Waiting on you" first (fix X18), steps not
// phases (C3), and a card opens the Project page (no pop-up). Every old row is
// kept (scope C2, 21 rows).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Folder } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { projectShown, projectStatusWords, sortProjectsForClient, stepsWords, updatedWords, type RequestFilter } from "../../../lib/consultingClient";
import { PLATFORM_ACCENT } from "../../../config/productTheme";
import { BookDiscoveryCard, Empty, ErrorCard, Loading, PageHeading } from "../../../components/consulting/v2/ClientBits";

export interface ClientProjectCard {
  project_id: string;
  project_number: string;
  title: string;
  status: string;
  category: string | null;
  color: string | null;
  current_step: string | null;
  steps_total: number;
  steps_done: number;
  updated_at: string;
  target?: string | null;
}

interface NewModelProject {
  project_id: string; name?: string | null; status: string; category_name?: string | null;
  current_milestone_name?: string | null; milestones_total_count?: number; milestones_complete_count?: number;
  updated_at: string; target_end_date?: string | null; project_number?: string | null;
}
interface LumenProject {
  project_id: string; project_number: string; title: string; status: string; project_type_display?: string | null;
  project_type_color?: string | null; current_phase_name?: string | null; phase_count?: number; phases_completed?: number;
  updated_at: string; target_completion_date?: string | null;
}

/** GET /consulting/projects, falling back to the legacy list (scope C2.8). */
export async function loadClientProjects(get: <T>(path: string) => Promise<T>): Promise<ClientProjectCard[]> {
  try {
    const r = await get<NewModelProject[] | { projects?: unknown }>("/consulting/projects"); // parity: C2.8
    if (Array.isArray(r)) {
      return r.map((p) => ({
        project_id: p.project_id, project_number: p.project_number || "", title: p.name || "Untitled project", status: p.status,
        category: p.category_name || null, color: null, current_step: p.current_milestone_name || null,
        steps_total: p.milestones_total_count ?? 0, steps_done: p.milestones_complete_count ?? 0, updated_at: p.updated_at, target: p.target_end_date || null,
      }));
    }
  } catch { /* the legacy list below */ }
  const legacy = await get<{ projects: LumenProject[] }>("/consulting-projects");
  return (legacy?.projects || []).map((p) => ({
    project_id: p.project_id, project_number: p.project_number || "", title: p.title, status: p.status,
    category: p.project_type_display || null, color: p.project_type_color || null, current_step: p.current_phase_name || null,
    steps_total: p.phase_count ?? 0, steps_done: p.phases_completed ?? 0, updated_at: p.updated_at, target: p.target_completion_date || null,
  }));
}

export function ClientProjectsPage() {
  const { get, ready } = useOliverApi();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ClientProjectCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<RequestFilter>("active");

  const load = useCallback(async () => {
    if (!ready) return;
    setError(null);
    try { setProjects(await loadClientProjects(get)); }
    catch (e) { setError(apiErrorMessage(e)); setProjects([]); }
    finally { setLoading(false); }
  }, [get, ready]);
  useEffect(() => { void load(); }, [load]);

  const sorted = useMemo(() => sortProjectsForClient(projects), [projects]);
  const shown = sorted.filter((p) => projectShown(p.status, filter));

  if (loading) return <Loading what="your projects" parity="C2.5" />;
  if (error) return <ErrorCard what="your projects" message={error} onRetry={() => { setLoading(true); void load(); }} parity="C2.6" />;
  if (sorted.length === 0) {
    return (
      <div className="space-y-3">
        <Empty icon={<Folder className="h-8 w-8" />} title="No projects yet." parity="C2.7">
          When we kick off work for you, your projects appear here with their steps, files, and status. Want to get something started? Book a time below.
        </Empty>
        <BookDiscoveryCard variant="compact" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <PageHeading title="Your projects" sub="Projects that need you come first.">
        <select value={filter} onChange={(e) => setFilter(e.target.value as RequestFilter)} aria-label="Show" data-parity="C2.1 C2.2 C2.3"
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700">
          <option value="active">Active</option>
          <option value="all">All</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Canceled</option>
        </select>
      </PageHeading>
      {shown.length === 0 && (
        <Empty title={`No ${filter === "cancelled" ? "canceled" : filter} projects.`} parity="C2.4">Switch the filter above to see others.</Empty>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-tour="consulting-projects-cards" data-parity="C2.9 C2.10">
        {shown.map((p) => {
          const waiting = p.status === "awaiting_client_response";
          const pct = p.steps_total > 0 ? Math.round((p.steps_done / p.steps_total) * 100) : 0;
          const accent = p.color || PLATFORM_ACCENT;
          const done = p.status === "completed";
          return (
            <button key={p.project_id} type="button" onClick={() => navigate(`/app/consulting/projects/${p.project_id}`)} data-parity="C2.11 C2.21"
              className={`flex flex-col gap-1.5 rounded-xl border bg-white p-3 text-left hover:shadow-md ${waiting ? "border-amber-400 ring-2 ring-amber-100" : "border-slate-200"}`}>
              <div className="flex items-center justify-between gap-2">
                {p.category ? <span className="truncate rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: accent }} data-parity="C2.12">{p.category}</span> : <span />}
                <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${waiting ? "bg-amber-100 text-amber-800" : done ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-800"}`} data-parity="C2.15 C2.16">
                  {projectStatusWords(p.status)}
                </span>
              </div>
              {p.project_number && <span className="font-mono text-[11px] font-semibold text-slate-500" data-parity="C2.13">{p.project_number}</span>}
              <b className="text-sm text-slate-900" data-parity="C2.14">{p.title}</b>
              <span className="text-xs text-slate-600" data-parity="C2.17">
                {p.current_step ? <>Current step: <b>{p.current_step}</b></> : done ? "All steps complete" : "Current step: not started"}
              </span>
              {p.steps_total > 0 && (
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" data-parity="C2.18"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: accent }} /></div>
              )}
              <span className="text-[11px] text-slate-500" data-parity="C2.19 C2.20">
                {[p.steps_total > 0 ? stepsWords(p.steps_done, p.steps_total) : "", p.target ? `Target ${new Date(p.target).toLocaleDateString("en-US", { day: "numeric", month: "short" })}` : "", `Updated ${updatedWords(p.updated_at)}`].filter(Boolean).join(" · ")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ClientProjectsPage;
