// SparkJourneyBuilderPage - SPARK -> Journeys & Automations -> Journeys.
//
// 2026-10-14 (process-flow phase 1): journeys now run on the one process-flow
// engine. The top of the page lists the flows tagged "spark" (core.flow, via
// platform-api /me/flows); New journey creates one and opens FlowBuilderModal.
//
// Below them, "Legacy journeys" lists the older journeys (lumen.automation
// rows) that still run on SPARK's own engine; each opens in the legacy visual
// editor (journeyFlow/JourneyFlowModal) exactly as before. New journeys are
// made only on the new engine.
//
// Phase 2 (2026-10-14): "Start from a template" makes a journey from a flow
// template (the four recipes that used to be switches on the deleted
// Automations page: welcome, nudge quiet contacts, win back, birthday). The
// legacy section is marked Legacy; the legacy editor goes in phase 3.
import { useCallback, useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { JourneyFlowModal, type JourneyRow } from "../../components/spark/journeyFlow/JourneyFlowModal";
import { FlowsList } from "../../components/flows/FlowsList";
import { apiErrorMessage } from "../../lib/apiErrorMessage";

type Automation = JourneyRow;

const RECIPE_NAMES: Record<string, string> = {
  welcome: "Welcome recipe",
  re_engagement: "Re-engagement recipe",
  win_back: "Win-back recipe",
  birthday: "Birthday recipe",
};

export function SparkJourneyBuilderPage() {
  const { get, ready } = useSparkApi();
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [legacyLoading, setLegacyLoading] = useState(true);
  const [legacyError, setLegacyError] = useState<string | null>(null);
  const [openJourney, setOpenJourney] = useState<Automation | null>(null);

  const fetchAutomations = useCallback(async () => {
    if (!ready) return;
    setLegacyLoading(true); setLegacyError(null);
    try {
      const r = await get<{ data: Automation[] }>("/api/v1/automations");
      setAutomations(r?.data || []);
    } catch (err) { setLegacyError(`Your older journeys could not be loaded. ${apiErrorMessage(err)}`); }
    finally { setLegacyLoading(false); }
  }, [get, ready]);

  useEffect(() => { fetchAutomations(); }, [fetchAutomations]);

  return (
    <SparkPageShell
      title="Journeys"
      subtitle="Steps that run for each person on their own: emails, waits, tags and calls."
      help="New journey makes a journey and opens it in the builder; Start from a template makes one with its steps laid out. Pick how people enter (on a schedule, when something happens, or by hand), then click a + to add each step. Switch on starts it. Older journeys are listed underneath, marked Legacy, and open in the editor they were made in."
      loading={false}
      error={null}
    >
      <FlowsList tag="spark" newTags={["spark"]} newLabel="New journey" noun="journey" eyebrow="SPARK · Journey" product="spark" templates
        emptyWords="No journeys yet. Start one with New journey, or from a template." />

      <section data-legacy-journeys>
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
          Legacy journeys
          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700" data-legacy-badge>Legacy</span>
        </h2>
        <p className="mb-2 text-xs text-slate-500">Journeys made before the new builder. They keep running as they are and open in the editor they were made in. Make new journeys above.</p>
        {legacyError && <div role="alert" className="mb-2 rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200">{legacyError}</div>}
        {legacyLoading ? (
          <div className="rounded border border-slate-200 p-6 text-center text-sm text-slate-500">Loading...</div>
        ) : automations.length === 0 && !legacyError ? (
          <div className="rounded border border-slate-200 p-6 text-center text-sm text-slate-500">No older journeys.</div>
        ) : automations.length > 0 && (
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
      </section>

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
