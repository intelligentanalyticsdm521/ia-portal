// useIdaBasicSemantic - IDA Basic's meaning layer on our own server (16 Nov 2026): LUMEN
// POST /api/v1/ida/basic/semantic embeds the question with IDA's open-weight embedding model and
// answers the nearest How To sections. The question is sent as IDA read it (a follow-up with its
// subject named) and LUMEN keeps nothing of it. No outside AI: the model runs on LUMEN.
//
// Never in the way: no answer within SEMANTIC_WAIT_MS, an error, or a model that is not loaded
// gives null, and IDA Basic answers from its word search alone (exactly as before the model).
// Kept apart from hooks/useFreeAnswers.ts on purpose: the free answers' hook makes GETs only.
import { useCallback } from "react";
import { useSparkApi } from "./useSparkApi";
import { SEMANTIC_PATH, SEMANTIC_WAIT_MS, readSemantic, semanticBody } from "../lib/idaBasic/semanticClient";
import type { ServerSemantic } from "../lib/idaBasic/serverCorpus";
import type { Turn } from "../lib/idaBasic/engine";

export function useIdaBasicSemantic() {
  const spark = useSparkApi();
  return useCallback(async (question: string, turns: readonly Turn[]): Promise<ServerSemantic | null> => {
    if (!spark.ready) return null;
    const body = semanticBody(question, turns);
    if (!body) return null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      const late = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), SEMANTIC_WAIT_MS); });
      return readSemantic(await Promise.race([spark.post<unknown>(SEMANTIC_PATH, body), late]));
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }, [spark]);
}
