/**
 * ForgeDesignationsTab — which funds one gift is in, and how much in each.
 *
 * RESTORED. This editor lived on ForgeDonationDetailPage, which commit 2773087
 * deleted when the donation page became the record modal; getDesignations and
 * saveDesignations were left with no caller. From then on every gift entered
 * in the Portal sat in no fund and was reported as unrestricted. It now lives
 * on the gift's own "Funds" tab in the record modal, the same editor as
 * before: the running total is always visible, and Save stays off until the
 * split adds up to the gift (the server refuses one that does not, too).
 *
 * The arithmetic is in forgeDesignations.ts, where it is tested.
 *
 * Someone who can look but not change records (board, read only) sees the
 * split with no Add fund, Remove or Save, and the fund and amount fixed; the
 * record shows them why at the top (viewOnlyNotice). The API refuses the save
 * either way.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getDesignations, listEntity, saveDesignations, type ForgeParams,
} from '../../lib/forgeApi';
import { Button, EmptyState } from './ForgeLayout';
import { describeError } from './forgeErrors';
import {
  nextUnusedFund, summarizeSplit, toDesignationPayload, type DesignationRow, type FundOption,
} from './forgeDesignations';

type WithParams = <T>(fn: (p: ForgeParams) => Promise<T>) => Promise<T>;

export function ForgeDesignationsTab({ donationId, giftAmount, withParams, onSaved, canWrite = true }: {
  donationId: string;
  giftAmount: number | string | null | undefined;
  withParams: WithParams;
  /** Told after a save, so the record (and the list under it) can refetch. */
  onSaved?: () => void;
  /** False for someone who can look but not change records: nothing to press. */
  canWrite?: boolean;
}) {
  const [rows, setRows] = useState<DesignationRow[]>([]);
  const [funds, setFunds] = useState<FundOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null);
    Promise.all([
      withParams((p) => getDesignations(p, donationId)),
      withParams((p) => listEntity<{ fund_id: number; name: string; restriction: string | null }>(p, 'funds', { pageSize: 200 })),
    ])
      .then(([d, f]) => {
        if (cancelled) return;
        setRows(d.map((x) => ({ fund_id: Number(x.fund_id), amount: Number(x.amount) })));
        setFunds(f.data);
      })
      .catch((err) => { if (!cancelled) setError(describeError(err, "this gift's funds")); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [withParams, donationId]);

  const summary = useMemo(() => summarizeSplit(rows, giftAmount ?? 0), [rows, giftAmount]);
  const unused = nextUnusedFund(funds, rows);

  const save = useCallback(async () => {
    setSaving(true); setError(null); setSaved(null);
    try {
      const out = await withParams((p) => saveDesignations(p, donationId, toDesignationPayload(rows)));
      setRows(out.map((x) => ({ fund_id: Number(x.fund_id), amount: Number(x.amount) })));
      setSaved('Saved. The fund reports now include this gift.');
      onSaved?.();
    } catch (err) {
      setError(describeError(err, "this gift's funds"));
      console.error(err);
    } finally { setSaving(false); }
  }, [withParams, donationId, rows, onSaved]);

  if (loading) return <div className="py-10 text-center text-sm text-slate-500">Loading funds…</div>;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        {/* Said beside the Save button that produced it. */}
        {error && <span className="mr-auto text-sm text-red-700">{error}</span>}
        {!error && saved && <span className="mr-auto text-sm text-emerald-700">{saved}</span>}
        {canWrite && unused && (
          <Button onClick={() => { setSaved(null); setRows((cur) => [...cur, { fund_id: Number(unused.fund_id), amount: 0 }]); }}>
            Add fund
          </Button>
        )}
        {canWrite && (
          <Button variant="primary" onClick={save} disabled={!summary.reconciles || saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        )}
      </div>

      {funds.length === 0 ? (
        <EmptyState>There are no funds yet. Add one on the Funds screen, then come back to place this gift.</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState>{canWrite ? 'This gift is not in any fund yet. Press Add fund to place it.' : 'This gift is not in any fund yet.'}</EmptyState>
      ) : (
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Fund"
                className="min-w-[14rem] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                value={r.fund_id}
                disabled={!canWrite}
                onChange={(e) => { setSaved(null); setRows((cur) => cur.map((x, j) => (j === i ? { ...x, fund_id: Number(e.target.value) } : x))); }}
              >
                {funds.map((f) => (
                  <option key={String(f.fund_id)} value={Number(f.fund_id)}>
                    {f.name}{f.restriction && f.restriction !== 'unrestricted' ? ' (restricted)' : ''}
                  </option>
                ))}
              </select>
              <input
                aria-label="Amount"
                className="w-32 rounded-lg border border-slate-200 px-3 py-2 text-right text-sm tabular-nums text-slate-900"
                value={r.amount}
                inputMode="decimal"
                readOnly={!canWrite}
                onChange={(e) => { setSaved(null); setRows((cur) => cur.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x))); }}
              />
              {canWrite && (
                <Button variant="danger" onClick={() => { setSaved(null); setRows((cur) => cur.filter((_, j) => j !== i)); }}>
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* The running total, visible whenever there is a line, so a split can
          never be saved in a state that would silently break fund reporting.
          With no lines the empty state above already says so; showing both
          printed the same sentence twice. */}
      {rows.length > 0 && (
        <div className={`mt-4 rounded-lg px-3 py-2 text-sm ${
          summary.reconciles ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
        }`}>
          {summary.message}
        </div>
      )}
    </div>
  );
}

export default ForgeDesignationsTab;
