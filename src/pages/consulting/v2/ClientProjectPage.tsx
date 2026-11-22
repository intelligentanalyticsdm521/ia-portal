// ClientProjectPage (v2) - Consulting > Projects > a project, as the client sees
// it (approved client mockup, 17 Nov 2026). A page with a back button, not the
// old two-tab pop-up: the header (number, title, category, status as words,
// target, description, progress), then Steps (with a key to the dots), Files,
// Requests (this project's board) and Notes (only notes the team marked
// "Visible to client"; a client's reply posts as a visible note and emails the
// project owner, question C6). Every old row is kept (scope C3, 30 rows).
//
// /app/consulting/projects/:projectId?tab=steps|files|requests|notes
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Folder } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { useAgencyName, agencyOrNeutral } from "../../../lib/agencyName";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import {
  STEP_DOT_KEY, isClientTurn, projectStatusWords, stageWords, stepDot, stepWords, type StepDot,
} from "../../../lib/consultingClient";
import { PLATFORM_ACCENT } from "../../../config/productTheme";
import { ClientFileRow, fileDate, type ClientFile } from "../../../components/consulting/v2/ClientFileRow";
import { ClientRequestPanel, type ClientRequest } from "../../../components/consulting/v2/ClientRequestPanel";
import { ClientRequestsBoard } from "../../../components/consulting/v2/ClientRequestsBoard";
import { Empty, ErrorCard, Loading } from "../../../components/consulting/v2/ClientBits";
import { loadClientFiles } from "./ClientFilesPage";

interface Milestone {
  milestone_id: string | number; sort_order: number; name: string; description?: string | null; status: string;
  due_at?: string | null; target_completion_date?: string | null; completed_at?: string | null;
  is_payment_trigger?: boolean | number | null; payment_amount_cents?: number | null;
}
interface Task { id: string; milestone_id?: string | number | null; title: string; stage: string }
interface DetailDoc { deliverable_id: string; kind?: string | null; description?: string | null; external_link?: string | null; milestone_id?: string | number | null; service_request_id?: string | null; is_client_supplied?: boolean | number | null }
interface Project {
  project_id: string; name?: string | null; title?: string | null; project_number?: string | null; status: string;
  description?: string | null; category_name?: string | null; project_type_display?: string | null; project_type_color?: string | null;
  target_end_date?: string | null; target_completion_date?: string | null;
}
interface Detail { project: Project; milestones: Milestone[]; tasks: Task[]; deliverables: DetailDoc[]; legacy: boolean }
interface Note { note_id: string; body: string; created_at: string; author_display_name?: string | null; is_mine?: boolean; visibility?: string }

const DOT: Record<StepDot, string> = { done: "#15803D", progress: "#1D5FD0", you: "#D97706", blocked: "#B42318", none: "#CBD5E1" };
type Tab = "steps" | "files" | "requests" | "notes";
const upper = (v: unknown) => String(v ?? "").toUpperCase();

async function loadDetail(get: <T>(path: string) => Promise<T>, id: string): Promise<Detail> {
  try {
    const r = await get<{ project: Project; milestones?: Milestone[]; tasks?: Task[]; deliverables?: DetailDoc[] }>(`/consulting/projects/${id}`); // parity: C3.6
    if (r?.project) return { project: r.project, milestones: r.milestones || [], tasks: r.tasks || [], deliverables: r.deliverables || [], legacy: false };
  } catch { /* the legacy project below */ }
  const l = await get<{ project: Project; phases?: Array<{ phase_id: number; phase_order: number; name: string; description?: string | null; status: string; target_completion_date?: string | null; completed_at?: string | null }> }>(`/consulting-projects/${id}`);
  return {
    project: l.project,
    milestones: (l.phases || []).map((p) => ({ milestone_id: p.phase_id, sort_order: p.phase_order, name: p.name, description: p.description, status: p.status, target_completion_date: p.target_completion_date, completed_at: p.completed_at })),
    tasks: [], deliverables: [], legacy: true,
  };
}

export function ClientProjectPage() {
  const { projectId = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const agencyName = agencyOrNeutral(useAgencyName());
  const { get, post, ready } = useOliverApi();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [files, setFiles] = useState<ClientFile[]>([]);
  const [requests, setRequests] = useState<ClientRequest[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openStep, setOpenStep] = useState<string | null>(null);
  const [openReq, setOpenReq] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [noteErr, setNoteErr] = useState<string | null>(null);
  const tab = (["steps", "files", "requests", "notes"].includes(params.get("tab") || "") ? params.get("tab") : "steps") as Tab;
  const setTab = (t: Tab) => { const n = new URLSearchParams(params); n.set("tab", t); setParams(n, { replace: true }); };

  const loadNotes = useCallback(async () => {
    try {
      const r = await get<{ notes: Note[] }>(`/consulting/projects/${projectId}/notes`);
      setNotes(Array.isArray(r?.notes) ? r.notes.filter((n) => !n.visibility || n.visibility === "client_visible") : []);
    } catch { setNotes([]); }
  }, [get, projectId]);

  const load = useCallback(async () => {
    if (!ready || !projectId) return;
    setError(null);
    try {
      const d = await loadDetail(get, projectId);
      setDetail(d);
      const [allFiles, allReqs] = await Promise.all([
        loadClientFiles(get).catch(() => [] as ClientFile[]),
        get<ClientRequest[]>("/consulting/requests").catch(() => [] as ClientRequest[]),
      ]);
      const byDoc = new Map(d.deliverables.map((x) => [upper(x.deliverable_id), x]));
      const byStep = new Map(d.milestones.map((m) => [upper(m.milestone_id), m]));
      setFiles(allFiles.filter((f) => upper(f.project_id) === upper(projectId)).map((f) => {
        const extra = byDoc.get(upper(f.deliverable_id));
        const step = byStep.get(upper(f.milestone_id));
        return {
          ...f, kind: extra?.kind || null, description: extra?.description || null, external_link: extra?.external_link || null,
          payment_step: !!step && (step.is_payment_trigger === true || step.is_payment_trigger === 1), payment_cents: step?.payment_amount_cents ?? null,
        };
      }));
      setRequests((Array.isArray(allReqs) ? allReqs : []).filter((r) => upper(r.project_id) === upper(projectId)));
      // The step that needs the client opens on its own.
      const you = d.milestones.find((m) => stepDot(m.status) === "you");
      setOpenStep((s) => s ?? (you ? String(you.milestone_id) : null));
      void loadNotes();
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally { setLoading(false); }
  }, [get, ready, projectId, loadNotes]);
  useEffect(() => { void load(); }, [load]);

  async function sendNote() {
    const b = draft.trim();
    if (!b || sending) return;
    setSending(true); setNoteErr(null);
    try {
      await post(`/consulting/projects/${projectId}/notes`, { body: b });
      setDraft("");
      await loadNotes();
    } catch (e) { setNoteErr(apiErrorMessage(e)); }
    finally { setSending(false); }
  }

  const p = detail?.project;
  const ms = useMemo(() => (detail?.milestones || []).slice().sort((a, b) => a.sort_order - b.sort_order), [detail]);
  const done = ms.filter((m) => stepDot(m.status) === "done").length;
  const pct = ms.length ? Math.round((done / ms.length) * 100) : 0;
  const reqOpen = requests.find((r) => upper(r.id) === upper(openReq)) || null;

  if (loading) return <Loading what="your project" parity="C3.7" />;
  if (error || !p) return <ErrorCard what="your project" message={error || "This project was not found."} onRetry={() => { setLoading(true); void load(); }} />;

  const title = p.name || p.title || "Untitled project";
  const category = p.category_name || p.project_type_display || null;
  const target = p.target_end_date || p.target_completion_date || null;
  const waiting = p.status === "awaiting_client_response";

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => navigate("/app/consulting/projects")} data-tour="consulting-project-back"
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
        <ArrowLeft className="h-3.5 w-3.5" /> Your projects
      </button>

      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-4" data-parity="C3.1 C3.2 C3.3 C3.4">
        <div className="flex flex-wrap items-center gap-2">
          {category && <span className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: p.project_type_color || PLATFORM_ACCENT }}>{category}</span>}
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${waiting ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>{projectStatusWords(p.status)}</span>
          {p.project_number && <span className="font-mono text-[11px] font-semibold text-slate-500">{p.project_number}</span>}
        </div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {target && <p className="text-xs text-slate-500">Target completion: {fileDate(target)}</p>}
        {p.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{p.description}</p>}
        {ms.length > 0 && <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: PLATFORM_ACCENT }} /></div>}
      </section>

      <div className="flex flex-col gap-1 border-b border-slate-200 sm:flex-row" role="tablist" data-tour="consulting-project-tabs" data-parity="C3.5">
        {([["steps", "Steps"], ["files", `Files (${files.length})`], ["requests", `Requests (${requests.length})`], ["notes", `Notes (${notes.length})`]] as Array<[Tab, string]>).map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} data-tour={`consulting-project-tab-${k}`}
            className={`-mb-px border-b-2 px-3 py-2 text-left text-xs font-semibold ${tab === k ? "text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}
            style={tab === k ? { borderColor: PLATFORM_ACCENT } : undefined}>
            {label}
          </button>
        ))}
      </div>

      {reqOpen && tab !== "requests" && <ClientRequestPanel key={reqOpen.id} request={reqOpen} onClose={() => setOpenReq(null)} onChanged={() => void load()} />}

      {tab === "steps" && (
        <div className="space-y-2" data-tour="consulting-project-steps">
          <div className="flex flex-col gap-1 text-[11px] text-slate-500 sm:flex-row sm:gap-3" data-parity="C3.11">
            {STEP_DOT_KEY.map((k) => (
              <span key={k.dot} className="inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: DOT[k.dot] }} />{k.label}</span>
            ))}
          </div>
          {ms.length === 0 && <Empty title="No steps for this project yet." parity="C3.8" />}
          {ms.map((m, i) => {
            const id = String(m.milestone_id);
            const tasks = (detail?.tasks || []).filter((t) => upper(t.milestone_id) === upper(id));
            const docs = files.filter((f) => upper(f.milestone_id) === upper(id)).length;
            const dot = stepDot(m.status);
            const isOpen = openStep === id;
            const due = m.due_at || m.target_completion_date;
            const when = m.completed_at ? `Completed ${fileDate(m.completed_at)}` : `${stepWords(m.status)}${due ? ` · target ${fileDate(due)}` : ""}`;
            return (
              <div key={id} className={`rounded-xl border bg-white p-3 ${dot === "you" ? "border-amber-400 ring-2 ring-amber-100" : "border-slate-200"}`} data-parity="C3.9 C3.10 C3.12">
                <button type="button" onClick={() => setOpenStep(isOpen ? null : id)} aria-expanded={isOpen}
                  className="flex w-full flex-col gap-1 text-left sm:flex-row sm:items-center sm:gap-3">
                  <span className="flex items-center gap-2">
                    <span className="inline-block h-3.5 w-3.5 flex-none rounded-full" style={{ background: DOT[dot] }} />
                    <b className="text-sm text-slate-900">{m.sort_order || i + 1}. {m.name}</b>
                  </span>
                  <span className="flex flex-wrap items-center gap-2 sm:ml-auto">
                    {tasks.length > 0 && <span className="rounded-full bg-slate-100 px-2 text-[10px] font-bold text-slate-600">{tasks.filter((t) => t.stage === "completed").length}/{tasks.filter((t) => t.stage !== "cancelled").length} tasks</span>}
                    <span className="whitespace-nowrap text-[11px] text-slate-500">{when}</span>
                  </span>
                </button>
                {m.description && <p className="mt-1 whitespace-pre-wrap pl-5 text-xs text-slate-600">{m.description}</p>}
                {isOpen && (
                  <div className="mt-2 space-y-1.5 pl-5" data-parity="C3.13 C3.14 C3.15 C3.16 C3.17">
                    <span className="text-xs font-bold text-slate-700">Work in this step</span>
                    {tasks.length === 0 && <div className="text-xs italic text-slate-400">Nothing scheduled in this step yet.</div>}
                    {tasks.map((t) => {
                      const tDocs = files.filter((f) => upper(f.service_request_id) === upper(t.id)).length;
                      const turn = isClientTurn(t.stage);
                      return (
                        <div key={t.id} className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs ${turn ? "bg-amber-50" : ""}`}>
                          <span className="min-w-0 truncate">
                            {t.stage === "completed" ? "✅ " : ""}
                            <button type="button" className="font-semibold hover:underline" style={{ color: PLATFORM_ACCENT }} onClick={() => setOpenReq(t.id)}>{t.title}</button>
                            {tDocs > 0 ? ` 📄${tDocs}` : ""}
                          </span>
                          <span className={`whitespace-nowrap rounded-full px-2 text-[10px] font-bold ${turn ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{stageWords(t.stage)}</span>
                        </div>
                      );
                    })}
                    {docs > 0 && (
                      <button type="button" onClick={() => setTab("files")} className="text-[11px] font-semibold hover:underline" style={{ color: PLATFORM_ACCENT }}>
                        {docs} file{docs === 1 ? "" : "s"}: see the Files tab
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "files" && (
        <div className="space-y-2" data-tour="consulting-project-files" data-parity="C3.18 C3.19">
          {files.length === 0
            ? <Empty icon={<Folder className="h-7 w-7" />} title="No files yet.">Files appear here as {agencyName} sends work for you.</Empty>
            : files.map((f) => <ClientFileRow key={f.deliverable_id} file={f} onChanged={() => void load()} />)}
        </div>
      )}

      {tab === "requests" && (
        <div className="space-y-2" data-tour="consulting-project-requests">
          <p className="text-xs text-slate-500">This project&apos;s requests. The same board as Requests, filtered to this project.</p>
          {reqOpen && <ClientRequestPanel key={reqOpen.id} request={reqOpen} onClose={() => setOpenReq(null)} onChanged={() => void load()} />}
          {requests.length === 0
            ? <Empty title="No requests on this project yet." />
            : <ClientRequestsBoard requests={requests} view="board" selectedId={openReq} onOpen={(r) => setOpenReq(r.id)} onChanged={() => void load()} />}
        </div>
      )}

      {tab === "notes" && (
        <div className="space-y-2" data-tour="consulting-project-notes">
          {notes.length === 0 && <p className="text-xs text-slate-400">No notes yet.</p>}
          <div className="space-y-1.5">
            {notes.map((n) => (
              <div key={n.note_id} className={`rounded-md px-2.5 py-1.5 text-sm ${n.is_mine ? "border border-slate-200 bg-white" : "bg-sky-50"}`}>
                <div className="text-[10px] text-slate-500">
                  {n.is_mine ? "You" : `${n.author_display_name || agencyName}${n.author_display_name && !n.author_display_name.includes(agencyName) ? ` · ${agencyName}` : ""}`} · {new Date(n.created_at).toLocaleString("en-US", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </div>
                <div className="whitespace-pre-wrap text-slate-800">{n.body}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <textarea data-tour="consulting-project-note" value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} placeholder="Write to the team on this project"
              className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs" />
            <button type="button" disabled={!draft.trim() || sending} onClick={sendNote}
              className="self-start rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" style={{ background: PLATFORM_ACCENT }}>
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
          {noteErr && <div className="text-[11px] text-rose-700">{noteErr}</div>}
          <span className="text-[11px] text-slate-500">Only notes the team marks &ldquo;Visible to client&rdquo; show here; team-only notes never do.</span>
        </div>
      )}
    </div>
  );
}

export default ClientProjectPage;
