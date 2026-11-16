// useIdaBasicLog - IDA Basic's learning log (16 Nov 2026, D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING).
//
// The questions IDA Basic could not place, the "Do you mean" it had to ask, the tickets it
// offered and sent, and how each troubleshooting step went, to LUMEN POST /api/v1/ida/basic/log.
// The question is anonymized first (lib/idaBasic/misses.ts) and the row names no business and no
// person. Kept apart from hooks/useFreeAnswers.ts on purpose: the free answers' hook makes GETs
// only (test/ask-argus-bubble.test.mjs), and this one POST is a log row, never a model.
import { useCallback } from "react";
import { useSparkApi } from "./useSparkApi";
import { LOG_PATH, logBody } from "../lib/idaBasic/misses";
import type { LogEntry } from "../lib/idaBasic/route";

export function useIdaBasicLog() {
  const spark = useSparkApi();
  return useCallback((entry: LogEntry | null | undefined, area?: string | null) => {
    if (!entry || !spark.ready) return;
    void spark.post(LOG_PATH, logBody(entry, area)).catch(() => { /* the log is best effort: an answer never waits on it */ });
  }, [spark]);
}
