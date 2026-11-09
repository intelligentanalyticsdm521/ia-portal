// help/tourState.ts - when this person last took each walkthrough.
//
// Server: oliver-api /onboarding/tour-state (read) and /onboarding/tour-mark
// (write), oliver.user_tour_state (migration 105). Keys are <group>-guided (the
// Tour) and <group>-walkthrough (Self Guided), the shape Settings > Tutorials has
// always used (arion-guided, spark-walkthrough, ...). A localStorage mirror keeps
// the dates through a cold API.
//
// Writers: the header's Help dropdown (GuidedTourLauncher) stamps a launch.
// Reader: Settings > Tutorials shows the dates. A read that fails shows no date
// and says nothing on screen (Brandon, 1 Nov 2026).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useOliverApi } from "../hooks/useOliverApi";

import { bumpRow, loadLocalState, saveLocalState, type LocalRow, type TourStateRow } from "./tourDates";
export { formatTakenDate, tourKey } from "./tourDates";

interface TourStateResponse {
  data: { items: TourStateRow[] };
}

/**
 * Stamp a launch: the local mirror at once, the server best-effort. A failed
 * write is logged for the developer tools only.
 */
export function useMarkTour() {
  const oliverApi = useOliverApi();
  return useCallback(async (key: string, action: "launched" | "completed" = "launched") => {
    const local = loadLocalState();
    local[key] = bumpRow(local[key] || { last_taken_at: null, last_completed_at: null, take_count: 0 }, action, new Date().toISOString());
    saveLocalState(local);
    if (!oliverApi.ready) return;
    try {
      await oliverApi.post<unknown>("/onboarding/tour-mark", { tour_key: key, action });
    } catch (err) {
      console.warn("[help] mark failed", key, action, err);
    }
  }, [oliverApi]);
}

/** The dates for Settings > Tutorials: the server's, else this browser's. Nothing when neither has one. */
export function useTourState() {
  const oliverApi = useOliverApi();
  const [serverState, setServerState] = useState<Record<string, TourStateRow>>({});
  const [localState] = useState<Record<string, LocalRow>>(() => loadLocalState());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!oliverApi.ready) return;
    let cancelled = false;
    setLoading(true);
    oliverApi
      .get<TourStateResponse>("/onboarding/tour-state")
      .then((res) => {
        if (cancelled) return;
        const map: Record<string, TourStateRow> = {};
        for (const row of res?.data?.items || []) map[row.tour_key] = row;
        setServerState(map);
      })
      // A failed read shows no date. Nothing on screen says so.
      .catch(() => { /* the local mirror, if any, stands in */ })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [oliverApi]);

  const cell = useMemo(() => (key: string) => {
    const s = serverState[key];
    const l = localState[key];
    return {
      last_taken_at: s?.last_taken_at || l?.last_taken_at || null,
      last_completed_at: s?.last_completed_at || l?.last_completed_at || null,
      take_count: s?.take_count || l?.take_count || 0,
    };
  }, [serverState, localState]);

  return { cell, loading };
}
