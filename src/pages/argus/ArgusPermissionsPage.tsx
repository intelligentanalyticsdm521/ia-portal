// ArgusPermissionsPage - Settings → ARGUS → What ARGUS may do (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06, approved mockup tab 6). The rules ARGUS
// follows before it does anything: Always, Ask first or Never for each kind
// of work, the defaults marked, and each kind's limit (the most
// people a campaign may go to, the most money an invoice or a refund may be,
// the most reminders or replies a day: each Always needs its one).
//
//   GET /argus/do/permissions        the rules
//   PUT /argus/do/permissions/:kind  { mode, limit? } when Save is pressed on a row
//
// The standing rules, kept on the screen too (lib/argusDo.ts ruleProblem):
// Always on a kind that sends, charges or refunds needs its limit; answering
// questions (read) is always on and can't change; refunds are Never by default
// and say "Only you can change this." Only an admin may save (403 otherwise).
// The server holds the same rules; this page never pretends a refused save went through.
import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { TONE, productColor, textOnColor } from "../../config/productTheme";
import { useArgusDoApi, useArgusDoEnabled } from "../../hooks/useArgusDo";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { ARGUS_SETTINGS_ROUTE, ARGUS_SETTINGS_TITLE } from "../../lib/argusSettings";
import {
  DO_OFF_WORDS, FIXED_NOTE, KIND_LIMITS, LIMIT_WORDS, MODE_LABELS, PERMISSIONS_INTRO, PERMISSIONS_TITLE, PERMISSIONS_WHY, REFUND_KIND, REFUND_NOTE,
  doFailure, limitFor, limitFromTyped, limitToTyped, limitValueOf, limitWords, ruleFixed, ruleProblem, setWords,
  type ArgusDoApi, type PermissionMode, type PermissionRule,
} from "../../lib/argusDo";

const PILL: Record<PermissionMode, string> = { always: TONE.ok.pill, ask: TONE.warn.pill, never: TONE.bad.pill };

interface Draft { mode: PermissionMode; max: string }

const draftOf = (r: PermissionRule): Draft => ({ mode: r.mode, max: limitToTyped(r.kind, limitValueOf(r.kind, r.limit)) });
const sameAs = (r: PermissionRule, d: Draft) => d.mode === r.mode && (!KIND_LIMITS[r.kind] || limitFromTyped(r.kind, d.max) === limitValueOf(r.kind, r.limit));

function RuleRow({ rule, onSave }: { rule: PermissionRule; onSave: (kind: string, mode: PermissionMode, limit: Record<string, unknown> | null) => Promise<string | null> }) {
  const [draft, setDraft] = useState<Draft>(() => draftOf(rule));
  const [saving, setSaving] = useState(false);
  const [said, setSaid] = useState<{ words: string; ok: boolean } | null>(null);
  const id = useId();
  useEffect(() => { setDraft(draftOf(rule)); }, [rule]);
  const dirty = !sameAs(rule, draft);
  const value = limitFromTyped(rule.kind, draft.max);
  const problem = ruleProblem(rule.kind, draft.mode, value);
  const field = KIND_LIMITS[rule.kind];
  const fixed = ruleFixed(rule.kind);
  const accent = productColor("argus");
  const save = async () => {
    if (problem || saving) return;
    setSaving(true);
    setSaid(null);
    const err = await onSave(rule.kind, draft.mode, limitFor(rule.kind, value));
    setSaving(false);
    setSaid(err ? { words: err, ok: false } : { words: "Saved.", ok: true });
  };
  return (
    <tr data-rule={rule.kind} className="align-top">
      <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-900">
        <span id={`${id}-label`}>{rule.label}</span>
        <span className={`ml-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${rule.default ? "bg-slate-100 text-slate-600" : "bg-sky-50 text-sky-800"}`} data-rule-set={rule.default ? "default" : "set"}>{setWords(rule)}</span>
        {rule.kind === REFUND_KIND && <span className="mt-0.5 block text-[11px] font-normal text-slate-600" data-refund-note>{REFUND_NOTE}</span>}
        {fixed && <span className="mt-0.5 block text-[11px] font-normal text-slate-600" data-fixed-note>{FIXED_NOTE}</span>}
      </th>
      <td className="py-2 pr-3">
        <span className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${PILL[rule.mode]}`} data-rule-mode={rule.mode}>{MODE_LABELS[rule.mode]}</span>
        <label className="sr-only" htmlFor={`${id}-mode`}>What ARGUS may do: {rule.label}</label>
        <select
          id={`${id}-mode`}
          aria-label={`What ARGUS may do: ${rule.label}`}
          value={draft.mode}
          onChange={(e) => { setDraft((d) => ({ ...d, mode: e.target.value as PermissionMode })); setSaid(null); }}
          className="mt-1 rounded border border-slate-300 px-1.5 py-1 text-xs disabled:opacity-60 sm:mt-0"
          disabled={fixed}
          data-rule-select
        >
          <option value="always">{MODE_LABELS.always}</option>
          <option value="ask">{MODE_LABELS.ask}</option>
          <option value="never">{MODE_LABELS.never}</option>
        </select>
      </td>
      <td className="py-2 pr-3 text-slate-700">
        {field ? (
          <span className="inline-flex flex-wrap items-center gap-1">
            <label htmlFor={`${id}-max`}>{LIMIT_WORDS[field].before}</label>
            <input
              id={`${id}-max`}
              type="text"
              inputMode={field === "maxAmountCents" ? "decimal" : "numeric"}
              value={draft.max}
              onChange={(e) => { setDraft((d) => ({ ...d, max: e.target.value })); setSaid(null); }}
              className="w-20 rounded border border-slate-300 px-1.5 py-1 text-xs"
              aria-label={`${LIMIT_WORDS[field].label}: ${rule.label}`}
              aria-describedby={`${id}-maxhelp`}
              data-rule-max
            />
            <span>{LIMIT_WORDS[field].after}</span>
            <span id={`${id}-maxhelp`} className="block w-full text-[11px] text-slate-500">{LIMIT_WORDS[field].help} Always needs it.</span>
          </span>
        ) : (
          <span data-rule-limit>{limitWords(rule)}</span>
        )}
      </td>
      <td className="py-2 text-right">
        {dirty && (
          <button
            type="button"
            onClick={() => void save()}
            disabled={!!problem || saving}
            aria-busy={saving || undefined}
            className="rounded px-2.5 py-1 text-xs font-semibold disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            style={{ background: accent, color: textOnColor(accent) }}
            data-rule-save
          >
            {saving ? "Saving..." : "Save"}
          </button>
        )}
        {dirty && problem && <p className={`mt-1 max-w-[16rem] text-left text-[11px] ${TONE.warn.text}`} role="status" data-rule-problem>{problem}</p>}
        {said && <p className={`mt-1 text-[11px] ${said.ok ? TONE.ok.text : TONE.bad.text}`} role={said.ok ? "status" : "alert"} data-rule-said={said.ok ? "ok" : "bad"}>{said.words}</p>}
      </td>
    </tr>
  );
}

/** The rules table on its own (the page hands it the server; a test hands it a fake). */
export function ArgusPermissionsView({ api, enabled }: { api: Pick<ArgusDoApi, "rules" | "setRule"> & { ready?: boolean }; enabled: boolean | null }) {
  const [rules, setRules] = useState<PermissionRule[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    if (enabled !== true || api.ready === false) return;
    let gone = false;
    api.rules().then(
      (r) => { if (!gone) { setRules(r); setLoadError(null); } },
      (err) => { if (!gone) setLoadError(doFailure(err).words); },
    );
    return () => { gone = true; };
  }, [api, enabled]);

  const save = async (kind: string, mode: PermissionMode, limit: Record<string, unknown> | null): Promise<string | null> => {
    try {
      const back = await api.setRule(kind, mode, limit);
      setRules((rs) => (rs || []).map((r) => (r.kind !== kind ? r : back && back.kind === kind ? back : { ...r, mode, limit, default: false, setAt: new Date().toISOString() })));
      return null;
    } catch (err) {
      return doFailure(err).words;
    }
  };

  if (enabled === null) return <p className="text-sm text-slate-500" role="status">Loading...</p>;
  if (enabled === false) return <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-permissions-off>{DO_OFF_WORDS}</p>;
  if (loadError) return <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.bad.box} ${TONE.bad.ring}`} role="alert" data-permissions-error>{loadError}</p>;
  if (!rules) return <p className="text-sm text-slate-500" role="status">Loading the rules...</p>;
  return (
    <div className="overflow-x-auto" data-permissions-table data-tour="argus-permissions-table">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-500">
            <th scope="col" className="py-1.5 pr-3 font-semibold">Kind of work</th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">ARGUS may</th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">Limit</th>
            <th scope="col" className="py-1.5 font-semibold"><span className="sr-only">Save</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rules.map((r) => <RuleRow key={r.kind} rule={r} onSave={save} />)}
        </tbody>
      </table>
    </div>
  );
}

export function ArgusPermissionsPage() {
  const api = useArgusDoApi();
  const enabled = useArgusDoEnabled(useEffectiveTenantId());
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6" data-argus-permissions>
      <div>
        <Link to={ARGUS_SETTINGS_ROUTE} className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          {ARGUS_SETTINGS_TITLE}
        </Link>
      </div>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold">{PERMISSIONS_TITLE}</h1>
        <p className="mt-1 text-sm text-gray-600">{PERMISSIONS_INTRO}</p>
      </section>
      <section className="rounded-lg border bg-white p-5">
        <ArgusPermissionsView api={api} enabled={enabled} />
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600" data-permissions-why>{PERMISSIONS_WHY}</p>
      </section>
    </div>
  );
}

export default ArgusPermissionsPage;
