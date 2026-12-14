// useNeedsYou — everything an employee left for the owner, from each product's
// own activity endpoint (contract ARGUS employees phase 1 §F.1, §F.4).
//
// No aggregating server: the Portal asks ARION, SPARK and OLIVER each for
// `?waiting=1` at once (Promise.allSettled), and each card's buttons call the
// route of the product that made it — one approval path per thing. A product
// the business does not have answers 403 and contributes nothing; any other
// failure is said, one line per source (lib/team.ts mergeNeedsYou). Never a
// silent empty list.
//
// OLIVER's answer also carries meta.holds: its roles held because OLIVER is
// not switched on for the business (or the plan could not be read). They are
// returned as `holds`, and the lists say them in one sentence above the cards.
//
// Loaded once per page (and again after a decision, so the card leaves). No
// polling (convention_data_fetching).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSparkApi } from './useSparkApi';
import { useOliverApi } from './useOliverApi';
import { useArionTeam } from './useTeam';
import { apiErrorMessage } from '../lib/apiErrorMessage';
import { markNeedsStale } from '../lib/idaNeedsYou';
import { useEffectiveTenantId } from '../lib/tenantContext';
import {
  WAITING_PATHS, approveBody, decidePathOk, decisionResult, holdsFromMeta, mergeHolds, mergeNeedsYou, sourceResult,
  type DecideEdits, type NeedsSource, type NeedsYouRow, type RoleHold,
} from '../lib/team';
import type { AgentActivityPayload, AgentActivityRow } from '../components/agents/types';

export interface DecideInput {
  edits?: DecideEdits | null;
  reason?: string;
  scheduledFor?: string | null;
  /** The owner read the held wording and approves it as written. */
  approveAnyway?: boolean;
}

export function useNeedsYou(sources: NeedsSource[]) {
  const businessId = useEffectiveTenantId();
  const arion = useArionTeam();
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const sourcesKey = sources.join(',');
  const [rows, setRows] = useState<NeedsYouRow[]>([]);
  const [failures, setFailures] = useState<Array<{ source: NeedsSource; words: string }>>([]);
  const [holds, setHolds] = useState<RoleHold[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const fns = useRef({ arion, spark, oliver });
  fns.current = { arion, spark, oliver };

  const fetchSource = useCallback(async (s: NeedsSource, held: RoleHold[]): Promise<AgentActivityRow[]> => {
    const { arion: a, spark: sp, oliver: o } = fns.current;
    if (s === 'arion') return a.waiting();
    // sparkApi does NOT strip the envelope; oliverApi DOES.
    if (s === 'spark') return (await sp.get<{ data: AgentActivityPayload }>(WAITING_PATHS.spark)).data?.rows || [];
    const payload = await o.get<AgentActivityPayload>(WAITING_PATHS.oliver);
    // meta.holds: OLIVER's roles held (not switched on, or the plan unread).
    held.push(...holdsFromMeta(payload?.meta));
    return payload?.rows || [];
  }, []);

  const ready = arion.ready && spark.ready && oliver.ready;

  const load = useCallback(async () => {
    const list = sourcesKey ? (sourcesKey.split(',') as NeedsSource[]) : [];
    setLoading(true);
    const held: RoleHold[] = [];
    const settled = await Promise.allSettled(list.map((s) => fetchSource(s, held)));
    const merged = mergeNeedsYou(list.map((s, i) => sourceResult(s, settled[i])));
    setRows(merged.rows);
    setFailures(merged.failures);
    setHolds(mergeHolds(held));
    setLoading(false);
    setLoadedOnce(true);
  }, [sourcesKey, fetchSource]);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  const send = useCallback(async (source: NeedsSource, path: string, body: Record<string, unknown>) => {
    const { arion: a, spark: sp, oliver: o } = fns.current;
    if (!decidePathOk(source, path)) {
      throw new Error("That button points somewhere this item didn't come from, so nothing was sent.");
    }
    if (source === 'arion') return a.post(path, body);
    if (source === 'spark') return sp.post<{ data?: unknown; words?: string }>(path, body);
    return o.post<{ words?: string }>(path, body);
  }, []);

  /**
   * One button on one card. On success the list is read again (the item leaves,
   * or comes back offering its next step, e.g. "Put it on your website"); on a
   * refusal nothing moves and the sentence is returned for the card to show.
   */
  const decide = useCallback(async (
    row: NeedsYouRow, which: 'approve' | 'skip' | 'publish', input: DecideInput = {},
  ): Promise<{ ok: boolean; words: string }> => {
    const d = row.decide || {};
    try {
      let out: unknown;
      if (which === 'approve' && d.approve) {
        out = await send(row.source, d.approve.path,
          approveBody(row.source, d.approve.path, d.approve, input.edits || null, input.scheduledFor, input.approveAnyway));
      } else if (which === 'skip' && d.skip) {
        out = await send(row.source, d.skip.path, input.reason ? { reason: input.reason } : {});
      } else if (which === 'publish' && d.publish) {
        out = await send(row.source, d.publish.path, {});
      } else {
        return { ok: false, words: "This item can't be decided here." };
      }
      // A 2xx can still say it failed (a social post approved but not handed to
      // the scheduler answers scheduled:false): that is said in rose, not green.
      const result = decisionResult(which, out);
      // Home's and Ask IDA's Needs you hold their own copy of this list: it reads again next time it shows.
      markNeedsStale(businessId);
      await load();
      return result;
    } catch (err) {
      // A refused decision can still have CHANGED the item (an answered review
      // stands down). Read the list again so the card says what is true now.
      markNeedsStale(businessId);
      await load().catch(() => {});
      return { ok: false, words: apiErrorMessage(err) };
    }
  }, [send, load, businessId]);

  return useMemo(
    () => ({ rows, failures, holds, loading, loadedOnce, reload: load, decide }),
    [rows, failures, holds, loading, loadedOnce, load, decide],
  );
}
