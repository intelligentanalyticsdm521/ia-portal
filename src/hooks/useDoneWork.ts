// useDoneWork - Home > Work > Done's work history: each product's recent agent rows, decided ones kept (lib/homeWork.ts
// doneWorkRows). Read once when Done opens; Try again reads every source again. A product the business does not have
// (403) has nothing to show, never a failure line. Written by Claude 14 Dec 2026 (D-HOME-DONE-NOT-WORK-HISTORY).
import { useCallback, useEffect, useState } from "react";
import { useSparkApi } from "./useSparkApi";
import { useOliverApi } from "./useOliverApi";
import { useArionTeam } from "./useTeam";
import { statusOfError, type NeedsSource } from "../lib/team";
import { DONE_PATHS, doneWorkRows, type DoneWorkRow } from "../lib/homeWork";
import type { AgentActivityPayload, AgentActivityRow } from "../components/agents/types";

export interface DoneWork {
  rows: DoneWorkRow[];
  failures: string[];
  loading: boolean;
  reload: () => void;
}

export function useDoneWork(): DoneWork {
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const arion = useArionTeam();
  const ready = spark.ready && oliver.ready && arion.ready;
  const [state, setState] = useState<{ rows: DoneWorkRow[]; failures: string[]; loading: boolean }>({ rows: [], failures: [], loading: true });
  const [rev, setRev] = useState(0);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    const list: NeedsSource[] = ["arion", "spark", "oliver"];
    const fetchOne = async (s: NeedsSource): Promise<AgentActivityRow[]> => {
      if (s === "arion") return arion.history();
      if (s === "spark") return (await spark.get<{ data: AgentActivityPayload }>(DONE_PATHS.spark)).data?.rows || [];
      return (await oliver.get<AgentActivityPayload>(DONE_PATHS.oliver))?.rows || [];
    };
    void Promise.allSettled(list.map(fetchOne)).then((settled) => {
      if (!live) return;
      const reads = list.map((source, i) => {
        const r = settled[i];
        if (r.status === "fulfilled") return { source, rows: r.value, failed: false };
        return { source, rows: [], failed: statusOfError(r.reason) !== 403 };
      });
      const merged = doneWorkRows(reads);
      setState({ ...merged, loading: false });
    });
    return () => { live = false; };
    // The readers' identities follow their tokens; a new read is asked for by rev.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, rev]);

  const reload = useCallback(() => setRev((n) => n + 1), []);
  return { ...state, reload };
}
