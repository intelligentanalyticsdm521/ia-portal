// SparkCustomerLifecyclePage — SPARK -> Settings -> Customer lifecycle.
//
// Brandon, 20 Oct 2026: "there is no path to actually set the customer
// lifecycle and let the clients modify their lifecycle and define when someone
// is a lead vs a prospect vs customer or adjust it to moderate/advanced/basic."
//
// One page: pick Basic / Moderate / Advanced (each stage listed in plain words),
// and under each stage the rules that put someone there, each automatic rule
// with its switch (on unless switched off) and the Past customer day count.
// Save applies from now on and never moves anybody: a person on a stage the
// new ladder does not show keeps it (the page says how many).
//
// Endpoints:
//   LUMEN  GET/PUT /api/v1/lifecycle/settings   the ladder, the days, the rules
//   OLIVER GET/PATCH /lifecycle/config          only when the business has OLIVER:
//          qualify_trigger (the "A booking is confirmed" rule: OLIVER switches
//          its journey) and oliver_create_trigger (when a person is added to
//          OLIVER as a customer)
//
// Replaces SparkLifecyclePage (/app/spark/lifecycle), which mixed two preset
// pickers and was not on the menu; that address now opens this page.
//
// 20 Oct 2026 (Brandon: "I want them to be considered a prospect but still
// stay in the leads inbox"): each stage counts its people in contacts AND in
// the Lead Inbox ("Prospect: 16 people now (12 in your Lead Inbox, 4 in
// contacts)"), and "When they become an OLIVER customer" starts on "When they
// move to your contacts" (OLIVER's eager, the default since oliver migration 238).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { TONE } from "../../config/productTheme";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  PRESETS, PRESET_LABELS, PRESET_STAGES, stageLabel, stageRules, readSettings, keptOff, stageCountWords,
  type LifecyclePreset, type LifecycleRule, type LifecycleSettings as Settings,
} from "../../lib/lifecycleStages";

interface OliverConfig {
  qualify_trigger: "manual" | "on_quote_or_meeting" | "every_lead";
  oliver_create_trigger: "eager" | "on_prospect" | "manual";
  /** "When a job is scheduled, move the customer to" (22 Nov 2026): a stage, "none", or null = Customer. */
  job_scheduled_stage?: string | null;
}

/**
 * The stages a booked job can move a customer to on this ladder: the forward
 * rungs (Prospect ... Customer), never a past, re-engaged or disqualified one,
 * plus "leave it alone". Brandon, 22 Nov 2026: "Schedule job should probably
 * move them but that's the customer lifecycle they can choose from". PURE.
 */
export function jobScheduledChoices(preset: LifecyclePreset): Array<{ id: string; label: string }> {
  const forward = PRESET_STAGES[preset].filter((st) => !["lead", "past_customer", "repeat_customer", "disqualified"].includes(st));
  return [
    ...forward.map((st) => ({ id: st, label: st === "active_customer" ? `${stageLabel(st)} (recommended)` : stageLabel(st) })),
    { id: "none", label: "Don't change their lifecycle status" },
  ];
}

/** "When they become an OLIVER customer": the choices, the default first (OLIVER's eager). PURE. */
function oliverCreateOptions(preset: LifecyclePreset): Array<{ id: OliverConfig["oliver_create_trigger"]; label: string }> {
  return [
    { id: "eager", label: "When they move to your contacts (recommended)" },
    { id: "on_prospect", label: `When they become a ${preset === "basic" ? "Prospect" : "Qualified prospect"} in your contacts` },
    { id: "manual", label: "Only when I press Add to OLIVER" },
  ];
}

const PRESET_WORDS: Record<LifecyclePreset, string> = {
  basic: "Simple and easy to follow. The right start for most businesses.",
  moderate: "Adds Qualified prospect and Proposal sent, for a business that books calls and sends proposals.",
  advanced: "Every lifecycle status, including Engaged prospect, Negotiation, Proposal lapsed and Disqualified.",
};

export function SparkCustomerLifecyclePage() {
  const spark = useSparkApi();
  // The hook's functions are stable (useCallback); the object around them is not.
  const { get: oliverGet, patch: oliverPatch } = useOliverApi();
  const [saved, setSaved] = useState<Settings | null>(null);
  const [draft, setDraft] = useState<Settings | null>(null);
  const [oliverSaved, setOliverSaved] = useState<OliverConfig | null>(null);
  const [oliverDraft, setOliverDraft] = useState<OliverConfig | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!spark.ready) return;
    setLoadError(null);
    try {
      const s = readSettings(await spark.get<unknown>("/api/v1/lifecycle/settings"));
      setSaved(s);
      setDraft(s);
    } catch (err) { setLoadError(err); }
    // OLIVER's two settings, only for a business that has OLIVER (a refusal hides them).
    try {
      const c = await oliverGet<OliverConfig>("/lifecycle/config");
      if (c && typeof c === "object" && "qualify_trigger" in c) {
        const o = { qualify_trigger: c.qualify_trigger, oliver_create_trigger: c.oliver_create_trigger, job_scheduled_stage: c.job_scheduled_stage ?? "active_customer" };
        setOliverSaved(o);
        setOliverDraft(o);
      }
    } catch { setOliverSaved(null); setOliverDraft(null); }
  }, [spark, oliverGet]);
  useEffect(() => { void load(); }, [load]);

  const dirty = useMemo(() => JSON.stringify(saved && { p: saved.preset, d: saved.past_customer_days, r: saved.rules }) !== JSON.stringify(draft && { p: draft.preset, d: draft.past_customer_days, r: draft.rules })
    || JSON.stringify(oliverSaved) !== JSON.stringify(oliverDraft), [saved, draft, oliverSaved, oliverDraft]);
  const daysProblem = draft && (!Number.isInteger(draft.past_customer_days) || draft.past_customer_days < draft.days_min || draft.past_customer_days > draft.days_max)
    ? `The days must be a whole number from ${draft.days_min} to ${draft.days_max}.` : null;

  async function save() {
    if (!draft || daysProblem) return;
    setSaving(true); setNotice(null); setError(null);
    try {
      const out = readSettings(await spark.put<unknown>("/api/v1/lifecycle/settings", {
        preset: draft.preset, past_customer_days: draft.past_customer_days, rules: draft.rules,
      }));
      setSaved(out);
      setDraft(out);
      const sentences = [`Saved. Your customer lifecycle is ${PRESET_LABELS[out.preset]}, from now on.`];
      if (out.kept_off_ladder) sentences.push(`${out.kept_off_ladder} ${out.kept_off_ladder === 1 ? "person keeps a lifecycle status" : "people keep lifecycle statuses"} ${PRESET_LABELS[out.preset]} does not show; nobody was moved.`);
      if (oliverDraft && JSON.stringify(oliverDraft) !== JSON.stringify(oliverSaved)) {
        const o = await oliverPatch<OliverConfig & { booking_rule?: { sentence?: string } }>("/lifecycle/config", {
          qualify_trigger: oliverDraft.qualify_trigger, oliver_create_trigger: oliverDraft.oliver_create_trigger,
          job_scheduled_stage: oliverDraft.job_scheduled_stage ?? "active_customer",
        });
        const next = { qualify_trigger: o.qualify_trigger, oliver_create_trigger: o.oliver_create_trigger, job_scheduled_stage: o.job_scheduled_stage ?? "active_customer" };
        setOliverSaved(next);
        setOliverDraft(next);
        if (o.booking_rule?.sentence) sentences.push(o.booking_rule.sentence);
      }
      setNotice(sentences.join(" "));
    } catch (err) {
      setError(`That was not saved. ${apiErrorMessage(err)}`);
    } finally { setSaving(false); }
  }

  if (!draft) {
    return (
      <SparkPageShell title="Customer lifecycle" subtitle="How a person moves from Lead to Customer, and what moves them by itself." loading={!loadError} error={loadError}>
        <div className="p-6 text-sm text-slate-500">{loadError ? "Your customer lifecycle could not be loaded." : "Loading..."}</div>
      </SparkPageShell>
    );
  }

  const setRule = (k: LifecycleRule, on: boolean) => setDraft({ ...draft, rules: { ...draft.rules, [k]: on } });
  const bookingOn = oliverDraft ? oliverDraft.qualify_trigger !== "manual" : false;
  const offLadder = keptOff(draft.preset, draft.counts);

  return (
    <SparkPageShell
      title="Customer lifecycle"
      subtitle="How a person moves from Lead to Customer, and what moves them by itself."
      help="Pick the lifecycle statuses you want to see on your contacts, then switch off any rule you would rather do by hand. Changes apply from now on; nobody already on a lifecycle status is moved."
    >
      <div className="max-w-4xl space-y-6 p-6" data-customer-lifecycle>
        <section className="space-y-2" data-lifecycle-presets>
          <h2 className="text-sm font-semibold text-slate-800">1. Pick your lifecycle statuses</h2>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {PRESETS.map((p) => {
              const on = draft.preset === p;
              return (
                <label key={p} className={`flex cursor-pointer flex-col gap-1 rounded-lg border-2 bg-white p-3 text-xs transition ${on ? "border-[#EF6C33]" : "border-slate-200 hover:border-slate-400"}`} data-lifecycle-preset={p}>
                  <span className="flex items-center gap-2">
                    <input type="radio" name="lifecycle_preset" checked={on} onChange={() => setDraft({ ...draft, preset: p })} />
                    <span className="text-sm font-semibold text-slate-900">{PRESET_LABELS[p]}</span>
                    {p === "basic" && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">For a new business</span>}
                  </span>
                  <span className="text-slate-700">{PRESET_STAGES[p].map(stageLabel).join(" → ")}</span>
                  <span className="text-slate-500">{PRESET_WORDS[p]}</span>
                </label>
              );
            })}
          </div>
          {offLadder > 0 && (
            <p className={`text-xs ${TONE.warn.text}`} data-lifecycle-kept>
              {offLadder} {offLadder === 1 ? "person is" : "people are"} on a lifecycle status {PRESET_LABELS[draft.preset]} does not show. They keep it (under Other on your board) until you move them.
            </p>
          )}
        </section>

        <section className="space-y-3" data-lifecycle-rules>
          <h2 className="text-sm font-semibold text-slate-800">2. The lifecycle statuses, and what puts someone there</h2>
          {stageRules(draft.preset).map((s) => (
            <div key={s.stage} className="rounded-lg border border-slate-200 bg-white p-3" data-lifecycle-stage={s.stage}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">{s.label}</span>
                <span className="text-[11px] text-slate-500" data-lifecycle-count={s.stage}>{stageCountWords(s.stage, draft)}</span>
              </div>
              <ul className="mt-1.5 space-y-1.5">
                {s.lines.map((l) => {
                  if (l.booking) {
                    if (!oliverDraft) return null;
                    return (
                      <li key={l.text} className="text-xs text-slate-700" data-lifecycle-booking-rule>
                        <label className="flex items-start gap-2">
                          <input type="checkbox" name="qualify_trigger" className="mt-0.5" checked={bookingOn}
                            onChange={(e) => setOliverDraft({ ...oliverDraft, qualify_trigger: e.target.checked ? "on_quote_or_meeting" : "manual" })} />
                          <span>{l.text}</span>
                        </label>
                        <p className="ml-6 text-[11px] text-slate-500" data-qualify-trigger-note>{"Switching this on creates and switches on the 'Booking confirmed: the person becomes a prospect' journey; switching it off pauses it."}</p>
                      </li>
                    );
                  }
                  if (!l.rule) return <li key={l.text} className="text-xs text-slate-600">{l.text}</li>;
                  const rule = l.rule;
                  return (
                    <li key={l.text} className="text-xs text-slate-700" data-lifecycle-rule={rule}>
                      <label className="flex flex-wrap items-center gap-2">
                        <input type="checkbox" checked={draft.rules[rule]} onChange={(e) => setRule(rule, e.target.checked)} />
                        <span>{l.text}</span>
                        {l.days && (
                          <>
                            <input type="number" min={draft.days_min} max={draft.days_max} className="spark-field-input w-20 py-0.5 text-xs" value={draft.past_customer_days}
                              onChange={(e) => setDraft({ ...draft, past_customer_days: Number(e.target.value) })} data-lifecycle-days />
                            <span>days: Past customer. Checked once a day.</span>
                          </>
                        )}
                        {!draft.rules[rule] && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">Off: you do this by hand</span>}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {daysProblem && <p className={`text-xs ${TONE.bad.text}`}>{daysProblem}</p>}
          <p className="text-xs text-slate-600">You can always move a person yourself on their contact card, or with a workflow's Modify lifecycle step. A rule never moves anyone backwards by itself; the one exception is the daily Past customer check.</p>
        </section>

        {oliverDraft && (
          <section className="space-y-2" data-lifecycle-oliver>
            <h2 className="text-sm font-semibold text-slate-800">3. When they become an OLIVER customer</h2>
            <p className="text-xs text-slate-600">OLIVER works with your contacts. People waiting in your Lead Inbox are not in OLIVER until they move to your contacts.</p>
            {oliverCreateOptions(draft.preset).map((o) => (
              <label key={o.id} className="flex items-start gap-2 text-sm">
                <input type="radio" name="oliver_create_trigger" className="mt-1" checked={oliverDraft.oliver_create_trigger === o.id}
                  onChange={() => setOliverDraft({ ...oliverDraft, oliver_create_trigger: o.id as OliverConfig["oliver_create_trigger"] })} />
                <span>{o.label}</span>
              </label>
            ))}
          </section>
        )}

        {oliverDraft && (
          <section className="space-y-2" data-lifecycle-job-scheduled>
            <h2 className="text-sm font-semibold text-slate-800">4. When a job is scheduled</h2>
            <p className="text-xs text-slate-600">When you book a time for one of their jobs, the job moves to Scheduled and the customer moves to:</p>
            <select
              className="spark-field-input max-w-xs text-sm"
              value={jobScheduledChoices(draft.preset).some((c) => c.id === oliverDraft.job_scheduled_stage) ? String(oliverDraft.job_scheduled_stage) : "active_customer"}
              onChange={(e) => setOliverDraft({ ...oliverDraft, job_scheduled_stage: e.target.value })}
              data-lifecycle-job-scheduled-stage
            >
              {jobScheduledChoices(draft.preset).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <p className="text-[11px] text-slate-500">Never backwards: someone already a customer (or past, re-engaged or disqualified) keeps their status.</p>
          </section>
        )}

        <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-6 py-3">
          <button type="button" onClick={() => void save()} disabled={!dirty || saving || !!daysProblem} className="spark-btn spark-btn-accent spark-btn-sm" data-lifecycle-save>
            {saving ? "Saving..." : "Save"}
          </button>
          {!dirty && !notice && <span className="text-xs text-slate-500">No unsaved changes.</span>}
          {dirty && <span className="text-xs text-slate-500">Saving applies from now on. Nobody already on a lifecycle status is moved.</span>}
          {notice && <span role="status" className={`rounded px-2 py-1 text-xs ${TONE.ok.box}`}>{notice}</span>}
          {error && <span role="alert" className={`rounded px-2 py-1 text-xs ${TONE.bad.box}`}>{error}</span>}
        </div>
      </div>
    </SparkPageShell>
  );
}

export default SparkCustomerLifecyclePage;
