// AutomationsList - ARGUS -> Automations (its own menu row since the flow
// phase 3 fix round; it was a tab on ARGUS -> Workflows): every per-feature knob
// across the products, grouped by product, each with a link to the page where
// it is set. The list is lib/automationKnobs.ts (built from the Portal's own
// feature pages until platform-api answers GET /me/flows/automations); a knob
// the plan does not include says what the plan needs.
import { Link } from "react-router-dom";
import { ChevronRight, Lock } from "lucide-react";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { AUTOMATION_KNOBS, knobGroups } from "../../lib/automationKnobs";
import { productColor, TONE } from "../../config/productTheme";

export function AutomationsList() {
  const gate = useFeatureGate();
  const groups = knobGroups(AUTOMATION_KNOBS, gate.ready ? gate : null);
  return (
    <section className="space-y-4" data-automations-list>
      <p className="text-xs text-slate-600">
        Settings that make something happen on their own, one on each feature. Each one is set on its own page; this is the list of all of them.
        Steps that run one after another for a person are workflows, under ARGUS → Workflows.
      </p>
      {groups.map((g) => (
        <div key={g.product} data-automations-group={g.product}>
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: productColor(g.product) }} aria-hidden="true" />
            {g.name}
          </div>
          <div className="overflow-hidden rounded border border-slate-200 bg-white">
            {g.rows.map((k) => (
              <Link key={k.key} to={k.route} data-automation-knob={k.key}
                className="flex items-center gap-3 border-b border-slate-100 p-3 last:border-b-0 hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900">{k.label}</div>
                  <div className="text-xs text-slate-600">{k.what}</div>
                  {k.lockWords && (
                    <div className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold ${TONE.warn.text}`}><Lock className="h-3 w-3" />{k.lockWords}</div>
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-700">Open</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export default AutomationsList;
