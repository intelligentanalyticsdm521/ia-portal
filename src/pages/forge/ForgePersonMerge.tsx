/**
 * ForgePersonMerge — merge two person records into one (HESTIA Phase 3, D5).
 *
 * An explicit staff action, never automatic, in two steps:
 *
 *   1. Pick the other record and which of the two to KEEP, then "Preview".
 *      The preview writes nothing. It lists every gift, pledge, role, record
 *      and note that will move to the kept record, anything that will stay
 *      with the archived one and why, and the blanks that will be filled in.
 *   2. "Merge these records" does exactly what the preview showed — or, if
 *      anything about the two records changed in between, nothing, and says
 *      to look at the preview again.
 *
 * Every refusal is shown beside the button that was pressed, in the API's own
 * words (they say what to do next).
 */
import { useCallback, useState } from 'react';
import { IadmModal } from '../../components/IadmModal';
import { mergePeople, previewPersonMerge, type MergePlan } from '../../lib/forgeApi';
import { Button } from './ForgeLayout';
import { ForgeEntityPicker } from './ForgeEntityPicker';
import { useForgeLabels } from './forgeCustomize';
import { mergedNotice, mergeSummary } from './forgeCustomizeCore';
import { describeError, useForgeApi } from './useForge';

export function ForgePersonMerge({
  personId, personName, initialOtherId, onClose, onMerged,
}: {
  personId: number;
  personName: string;
  /** Pre-chosen when started from a "Merge with …" button on a flagged record. */
  initialOtherId?: number;
  onClose: () => void;
  /** The id of the record that was kept. */
  /** keptId: the record kept; said: the sentence it shows (mergedNotice). */
  onMerged: (keptId: number, said: string) => void;
}) {
  const { withParams } = useForgeApi();
  const { names } = useForgeLabels();
  const person = names('people');
  const [otherId, setOtherId] = useState<number | null>(initialOtherId ?? null);
  const [keepThis, setKeepThis] = useState(true);
  const [plan, setPlan] = useState<MergePlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const keepId = keepThis ? personId : otherId;
  const mergeId = keepThis ? otherId : personId;

  const preview = useCallback(async () => {
    if (!otherId) { setErr(`Pick the other ${person.singular.toLowerCase()} record first.`); return; }
    setBusy(true); setErr(null);
    try {
      setPlan(await withParams((p) => previewPersonMerge(p, keepId as number, mergeId as number)));
    } catch (e) {
      setErr(describeError(e, 'the merge preview'));
      console.error(e);
    } finally { setBusy(false); }
  }, [otherId, keepId, mergeId, withParams, person.singular]);

  const merge = useCallback(async () => {
    if (!plan) return;
    setBusy(true); setErr(null);
    try {
      const r = await withParams((p) => mergePeople(p, plan.keep.id, plan.merge.id, plan.token));
      onMerged(r.keep.id, mergedNotice(plan));
    } catch (e) {
      setErr(describeError(e, 'this merge'));
      console.error(e);
    } finally { setBusy(false); }
  }, [plan, withParams, onMerged]);

  const summary = plan ? mergeSummary(plan) : null;

  return (
    <IadmModal
      open
      onClose={busy ? () => {} : onClose}
      product="forge"
      eyebrow={`${person.plural} · merge`}
      title={plan ? 'Check the merge' : `Merge ${personName} with another record`}
      size="info"
      z={80}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-sm text-red-600" role="alert">{err}</span>
          <div className="flex gap-2">
            {plan ? (
              <>
                <Button dataTour="forge-merge-back" onClick={() => { setPlan(null); setErr(null); }} disabled={busy}>Back</Button>
                <Button dataTour="forge-merge-confirm" variant="primary" onClick={merge} disabled={busy}>
                  {busy ? 'Merging…' : 'Merge these records'}
                </Button>
              </>
            ) : (
              <>
                <Button dataTour="forge-merge-cancel" onClick={onClose} disabled={busy}>Cancel</Button>
                <Button dataTour="forge-merge-preview" variant="primary" onClick={preview} disabled={busy}>
                  {busy ? 'Checking…' : 'Preview the merge'}
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 px-6 py-5 text-sm text-slate-700">
        {!plan ? (
          <>
            <p>
              Use this when two records are the same {person.singular.toLowerCase()}. Everything attached to the
              record you do not keep (gifts, pledges, roles, client and volunteer records, notes) moves to the
              one you keep, and the other is archived. You will see exactly what moves before anything changes.
            </p>
            <label className="block" data-tour="forge-merge-other">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">The other record</span>
              <ForgeEntityPicker
                entity="people"
                excludeId={personId}
                value={otherId ?? ''}
                onChange={(v) => { const n = Number(v); setOtherId(Number.isFinite(n) && n > 0 ? n : null); setErr(null); }}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm"
              />
            </label>
            <fieldset data-tour="forge-merge-keep">
              <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">Which record do you keep?</legend>
              <label className="mt-2 flex items-center gap-2">
                <input type="radio" name="keep" checked={keepThis} onChange={() => setKeepThis(true)} />
                Keep {personName} (#{personId}, the record you are looking at)
              </label>
              <label className="mt-1 flex items-center gap-2">
                <input type="radio" name="keep" checked={!keepThis} onChange={() => setKeepThis(false)} />
                Keep the other record{otherId ? ` (#${otherId})` : ''}
              </label>
            </fieldset>
          </>
        ) : (
          <>
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900" data-tour="forge-merge-check">
              {summary?.headline} Nothing has changed yet: this happens only when you press Merge.
            </p>
            {plan.groups.filter((g) => g.moving > 0).map((g) => (
              <section key={`m-${g.key}`}>
                <h3 className="font-semibold text-slate-900">{g.label}: {g.moving} will move to {plan.keep.name}</h3>
                {/* Every row, not a sample: this list IS the dry run. It scrolls
                    rather than truncating; only a group larger than the API
                    lists in one answer says how many it left out. */}
                <ul className="mt-1 max-h-48 list-disc overflow-y-auto pl-5 text-slate-600">
                  {g.rows.map((r, i) => <li key={`${r.id ?? i}`}>{r.label || `#${r.id}`}</li>)}
                  {g.moving > g.rows.length && <li>and {g.moving - g.rows.length} more not listed here</li>}
                </ul>
              </section>
            ))}
            {plan.groups.filter((g) => g.staying > 0).map((g) => (
              <section key={`s-${g.key}`}>
                <h3 className="font-semibold text-slate-900">{g.label}: {g.staying} will stay with the archived record</h3>
                <p className="text-slate-600">{g.staying_reason}</p>
                <ul className="mt-1 max-h-48 list-disc overflow-y-auto pl-5 text-slate-600">
                  {g.staying_rows.map((r, i) => <li key={`${r.id ?? i}`}>{r.label || `#${r.id}`}</li>)}
                  {g.staying > g.staying_rows.length && <li>and {g.staying - g.staying_rows.length} more not listed here</li>}
                </ul>
              </section>
            ))}
            {plan.fills.length > 0 && (
              <section>
                <h3 className="font-semibold text-slate-900">Filled in on {plan.keep.name}</h3>
                <ul className="mt-1 list-disc pl-5 text-slate-600">
                  {plan.fills.map((f) => <li key={f.field}>{f.label}: {f.value}</li>)}
                </ul>
              </section>
            )}
            <p className="text-xs text-slate-500">
              Both records keep their history, and the merge is written to it. The archived record can be found with
              “Show archived” on the {person.plural} list.
            </p>
          </>
        )}
      </div>
    </IadmModal>
  );
}

export default ForgePersonMerge;
