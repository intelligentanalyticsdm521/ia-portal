// OliverRulesTab - OLIVER -> Workflow & Automations -> Workflows -> Rules.
//
// The switches of OLIVER's rule library (booking and invoice confirmations,
// crew auto-assign, invoice when a job is finished, review requests). These
// rules still run on oliver-api's own rule runner (lib/automationDispatcher.js)
// until phase 3 turns each one into a template flow (scope D3: the switch
// stays on the feature's page). Moved here from the deleted
// OliverAutomationsPage (git show 9b47761^): the same switches, Test fire and
// recent runs, in the Portal's own look with colors from productTheme.
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Lock, Mail, MessageSquare, Bell, Zap, RefreshCw } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { Button } from "../ui";
import { ReportBar } from "../../insights/ReportBar";
import { useProductInsightsPayload } from "../../../hooks/useProductInsightsPayload";
import { TONE, SWITCH_TONE } from "../../../config/productTheme";
import {
  actionWords, canSwitch, eventWords, groupRules, listFrom, ruleLock, ruleNameFor, runDetailWords, runStatusWords,
  TEST_FIRE_SAMPLE, type AutomationRule, type RuleRun,
} from "../../../lib/oliverRules";

export function OliverRulesTab() {
  const insightsPayload = useProductInsightsPayload("oliver").payload;
  const { get, patch, post, ready } = useOliverApi();
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [runs, setRuns] = useState<RuleRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [openRule, setOpenRule] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    setRunsError(null);
    try { setRuns(listFrom<RuleRun>(await get<unknown>("/automations/runs?limit=100"))); }
    catch (e) { setRunsError(`Recent runs could not be loaded. ${apiErrorMessage(e)}`); }
  }, [get]);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setRules(listFrom<AutomationRule>(await get<unknown>("/automations/rules"))); }
    catch (e) { setError(`The rules could not be loaded. ${apiErrorMessage(e)}`); }
    finally { setLoading(false); }
    void loadRuns();
  }, [get, loadRuns]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  async function toggleRule(rule: AutomationRule, next: boolean) {
    if (!canSwitch(rule, next)) return;
    setNotice(null);
    setRules((rows) => rows.map((r) => (r.key === rule.key ? { ...r, is_enabled: next } : r)));
    try {
      await patch(`/automations/rules/${encodeURIComponent(rule.key)}`, { is_enabled: next });
      setNotice({ ok: true, text: `"${rule.name}" is ${next ? "on" : "off"}.` });
    } catch (e) {
      setRules((rows) => rows.map((r) => (r.key === rule.key ? { ...r, is_enabled: !next } : r)));
      setNotice({ ok: false, text: `"${rule.name}" was not switched ${next ? "on" : "off"}. ${apiErrorMessage(e)}` });
    }
  }

  async function testFire(rule: AutomationRule) {
    setBusy(rule.key); setNotice(null);
    try {
      await post(`/automations/rules/${encodeURIComponent(rule.key)}/test-fire`, { payload: TEST_FIRE_SAMPLE });
      setNotice({ ok: true, text: `Test fired for "${rule.name}". The result shows under Recent runs.` });
      await loadRuns();
    } catch (e) {
      setNotice({ ok: false, text: `The test for "${rule.name}" did not run. ${apiErrorMessage(e)}` });
    } finally { setBusy(null); }
  }

  const groups = useMemo(() => groupRules(rules), [rules]);

  return (
    <div data-oliver-rules>
      <ReportBar product="oliver" detail={insightsPayload?.detail} reports={[{ id: "oliver_automation_runs", label: "Fired vs failed" }]} />
      <p className="mb-3 text-xs text-slate-600">
        Ready-made rules that run on their own: confirmations, reminders, invoices and review requests. Switch off any you do not want.
        Each one moves into a workflow template later; until then its switch lives here.
      </p>
      {notice && (
        <div role={notice.ok ? "status" : "alert"} className={`mb-3 rounded px-3 py-2 text-xs ring-1 ${notice.ok ? `${TONE.ok.box} ${TONE.ok.ring}` : `${TONE.bad.box} ${TONE.bad.ring}`}`}>
          {notice.text}
        </div>
      )}
      {error && (
        <div role="alert" className={`mb-3 flex flex-wrap items-center gap-2 rounded px-3 py-2 text-xs ring-1 ${TONE.bad.box} ${TONE.bad.ring}`}>
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => void load()} className={`rounded border px-2 py-0.5 font-semibold ${TONE.bad.strongBorder}`}>Try again</button>
        </div>
      )}
      {loading && !rules.length ? (
        <div className="rounded border border-slate-200 p-6 text-center text-sm text-slate-500">Loading...</div>
      ) : !error && !groups.length ? (
        <div className="rounded border border-slate-200 p-6 text-center text-sm text-slate-500">No rules yet.</div>
      ) : (
        groups.map((g) => (
          <div key={g.key} className="card" style={{ marginBottom: 14 }} data-rule-group={g.key}>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">{g.label}</div>
            {g.rules.map((rule) => (
              <RuleRow key={rule.key} rule={rule} busy={busy === rule.key}
                isOpen={openRule === rule.key}
                onToggleOpen={() => setOpenRule(openRule === rule.key ? null : rule.key)}
                onToggleEnabled={(next) => void toggleRule(rule, next)}
                onTestFire={() => void testFire(rule)} />
            ))}
          </div>
        ))
      )}

      <div className="card" data-rule-runs>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-slate-900">Recent runs</div>
            <div className="text-xs text-slate-600">The last 100 times a rule ran. If a rule did not do what you expected, look here.</div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void loadRuns()}><RefreshCw size={12} /> Refresh</Button>
        </div>
        {runsError && <div role="alert" className={`mb-2 text-xs ${TONE.bad.text}`}>{runsError}</div>}
        {!runs.length && !runsError && (
          <div className="py-3 text-xs italic text-slate-500">No runs yet. Bookings, jobs and invoices fill this in as they happen.</div>
        )}
        {runs.map((r) => (
          <div key={r.run_id} className="grid items-center gap-2.5 border-b border-slate-100 py-2 last:border-b-0" style={{ gridTemplateColumns: "auto 1fr auto auto" }} data-rule-run={r.status}>
            <span className={`inline-block h-2 w-2 rounded-full ${r.status === "success" ? TONE.ok.dot : r.status === "failed" ? TONE.bad.dot : TONE.warn.dot}`} />
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-slate-900">{ruleNameFor(rules, r.rule_key)}</div>
              <div className="truncate text-[10px] text-slate-500">{runDetailWords(r)}</div>
            </div>
            <div className="text-[11px] text-slate-600">{runStatusWords(r.status)}</div>
            <div className="text-[10px] text-slate-500">{new Date(r.fired_at).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function actionIcon(action: string) {
  const cls = "h-3.5 w-3.5 text-slate-500";
  if (action.startsWith("send_email")) return <Mail className={cls} />;
  if (action.startsWith("send_sms")) return <MessageSquare className={cls} />;
  if (action.startsWith("send_push")) return <Bell className={cls} />;
  return <Zap className={cls} />;
}

function RuleRow({ rule, isOpen, busy, onToggleOpen, onToggleEnabled, onTestFire }: {
  rule: AutomationRule; isOpen: boolean; busy: boolean; onToggleOpen: () => void;
  onToggleEnabled: (next: boolean) => void; onTestFire: () => void;
}) {
  // oliver-api decides each rule on its catalog key and sends in_plan + needs.
  // Only a decided "not in the plan" locks; the words name the catalog's needs.
  const lock = ruleLock(rule);
  return (
    <div className="border-b border-slate-100 py-2.5 last:border-b-0" data-rule={rule.key}>
      <div className="grid items-center gap-2.5" style={{ gridTemplateColumns: "auto 1fr auto auto" }}>
        <button type="button" onClick={onToggleOpen} className="flex items-center text-slate-500" title="Details" aria-expanded={isOpen}>
          {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-slate-900">
            {actionIcon(rule.action_type)}
            {rule.name}
            {lock.locked && (
              <span className={`rounded-full px-1.5 py-px text-[9px] font-bold uppercase tracking-wide ${TONE.warn.pill}`} data-rule-needs>Needs {lock.needs}</span>
            )}
          </div>
          {rule.description && <div className="mt-0.5 text-[11px] leading-snug text-slate-500">{rule.description}</div>}
        </div>
        <Button variant="ghost" size="sm" onClick={onTestFire} disabled={busy}>{busy ? "Testing..." : "Test fire"}</Button>
        <RuleSwitch on={rule.is_enabled} label={rule.name}
          onChange={(next) => { if (canSwitch(rule, next)) onToggleEnabled(next); }} />
      </div>
      {isOpen && (
        <div className="mt-2.5 rounded-md bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
          <div><strong>When:</strong> {eventWords(rule.trigger_event)}</div>
          <div className="mt-1"><strong>Does:</strong> {actionWords(rule.action_type)}</div>
          {rule.tenant_overrides_params && <div className={`mt-1 font-semibold ${TONE.warn.strong}`}>Your business changed this rule's settings.</div>}
          {lock.locked && (
            <div className={`mt-2 inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 ${TONE.warn.box} ${TONE.warn.border}`}>
              <Lock className="h-3 w-3" /> Not in your plan. This rule needs {lock.needs}, so it cannot be switched on yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RuleSwitch({ on, label, onChange }: { on: boolean; label: string; onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`${label}: ${on ? "on" : "off"}`} onClick={() => onChange(!on)}
      className={`relative h-5 w-9 rounded-full transition-colors ${on ? SWITCH_TONE.on : SWITCH_TONE.off}`}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

export default OliverRulesTab;
