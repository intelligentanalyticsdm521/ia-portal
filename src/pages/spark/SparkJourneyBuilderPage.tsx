// SparkJourneyBuilderPage — the list of journeys; each opens in the visual builder.
//
// 2026-10-13: the list-of-steps editor that lived here (step ids, a raw JSON
// config box and three "step ID" dropdowns per step) is replaced by
// JourneyFlowModal, the visual builder: icons, product colors, arrows with
// yes / no labels and a + on every arrow. Replace means delete, so the old
// editor is gone; this page keeps the list of journeys, New journey, and each
// row's Active / Paused pill.
import { useCallback, useEffect, useState } from "react";
import { Plus, ChevronRight } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { JourneyFlowModal, type JourneyRow } from "../../components/spark/journeyFlow/JourneyFlowModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { productColor } from "../../config/productTheme";

type Automation = JourneyRow;

/** SPARK's color, for the "Name this journey" box (40% border, 5% fill). */
const SPARK = productColor("spark");

const RECIPE_NAMES: Record<string, string> = {
  welcome: "Welcome recipe",
  re_engagement: "Re-engagement recipe",
  win_back: "Win-back recipe",
  birthday: "Birthday recipe",
};

export function SparkJourneyBuilderPage() {
  const { get, post, ready } = useSparkApi();
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [openJourney, setOpenJourney] = useState<Automation | null>(null);

  const fetchAutomations = useCallback(async () => {
    if (!ready) return;
    setLoading(true); setError(null);
    try {
      const r = await get<{ data: Automation[] }>("/api/v1/automations");
      setAutomations(r?.data || []);
    } catch (err) { setError(err); }
    finally { setLoading(false); }
  }, [get, ready]);

  useEffect(() => { fetchAutomations(); }, [fetchAutomations]);

  // New journey -> name -> Create -> the builder opens on the empty journey.
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  async function createJourney() {
    const name = newName.trim();
    if (!name) return;
    setCreateError(null);
    try {
      const r = await post<{ data: Automation }>("/api/v1/automations", {
        name,
        // 'journey' is the multi-step type the builder edits. Created paused, so
        // an empty journey cannot start enrolling people the moment it exists.
        type: "journey",
        is_active: false,
      });
      const row = r?.data;
      if (!row?.id) { setCreateError("The journey was not created: the server sent nothing back. Try again."); return; }
      setNewName("");
      setCreating(false);
      await fetchAutomations();
      setOpenJourney(row);
    } catch (err) {
      setCreateError(apiErrorMessage(err));
    }
  }

  return (
    <SparkPageShell
      title="Journey Builder"
      subtitle={`${automations.length} journey${automations.length === 1 ? "" : "s"}`}
      actions={
        <button onClick={() => { setCreating(true); setCreateError(null); }} className="spark-btn spark-btn-accent">
          <Plus className="h-3.5 w-3.5" /> New journey
        </button>
      }
      help="Click a journey to open it in the builder. Each step is a card with its icon; arrows show what comes next, with yes and no sides on a branch. Click a + to add a step there, or a card to change it."
      loading={loading}
      error={error}
    >
      {creating && (
        <div className="mb-3 rounded border p-3" style={{ borderColor: `${SPARK}66`, background: `${SPARK}0D` }}>
          <div className="text-sm font-medium text-slate-800">Name this journey</div>
          <p className="mt-0.5 text-xs text-slate-600">
            It starts paused, so you can lay out the steps before anybody enters it.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); createJourney(); } }}
              placeholder="New client onboarding"
              className="min-w-[16rem] flex-1 rounded border border-slate-300 px-2 py-1 text-sm"
            />
            <button onClick={createJourney} disabled={!newName.trim()} className="spark-btn spark-btn-accent spark-btn-sm">
              Create
            </button>
            <button onClick={() => { setCreating(false); setNewName(""); setCreateError(null); }} className="text-xs text-slate-500 hover:text-slate-700">
              Cancel
            </button>
          </div>
          {createError && <div role="alert" className="mt-2 text-xs text-rose-700">{createError}</div>}
        </div>
      )}

      {automations.length === 0 && !loading ? (
        <div className="rounded border border-slate-200 p-12 text-center text-sm text-slate-500">
          No journeys yet. Start one with <strong>New journey</strong> above.
        </div>
      ) : (
        <div className="overflow-hidden rounded border border-slate-200 bg-white">
          {automations.map((a) => (
            <button key={a.id} onClick={() => setOpenJourney(a)} data-journey-row={a.id}
              className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left last:border-b-0 hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900">{a.name}</div>
                <div className="text-[11px] text-slate-500">
                  {a.template_key && RECIPE_NAMES[a.template_key] ? RECIPE_NAMES[a.template_key] : "Journey"}
                </div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${a.is_active ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {a.is_active ? "Active" : "Paused"}
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>
          ))}
        </div>
      )}

      <JourneyFlowModal
        open={!!openJourney}
        journey={openJourney}
        onClose={() => { setOpenJourney(null); fetchAutomations(); }}
        onChanged={(row) => {
          setAutomations((list) => list.map((x) => (x.id === row.id ? { ...x, ...row } : x)));
          setOpenJourney((cur) => (cur && cur.id === row.id ? { ...cur, ...row } : cur));
        }}
      />
    </SparkPageShell>
  );
}

export default SparkJourneyBuilderPage;
