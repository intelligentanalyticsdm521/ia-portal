// useAllDocuments - every written document across the plan, the same list Ask IDA's Documents entry shows
// (lib/idaDocuments.ts: five months, blog and social; written pieces and first drafts waiting for notes).
// Codex r13 documents-panel-clear-approved: "clear the approved ones" in a chat must count what the Documents list shows.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAgentKnowledge } from "./useAgentKnowledge";
import type { PlanItem } from "../lib/agentKnowledge";
import { DOCS_ROLES, documentMonths, documentRows } from "../lib/idaDocuments";

export function useAllDocuments(): { rows: PlanItem[] | null; tz: string | null; read: () => Promise<void>; error: unknown } {
  const api = useAgentKnowledge();
  const [rows, setRows] = useState<PlanItem[] | null>(null);
  const [tz, setTz] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const months = useMemo(() => documentMonths(), []);
  const read = useCallback(async () => {
    const reads = months.flatMap((m) => DOCS_ROLES.map((r) => api.plan(r, m, { withDrafts: true }).catch(() => null)));
    const out = await Promise.all(reads);
    setRows(documentRows(out.flatMap((o) => (o ? o.items : []))));
    const zone = out.find((o) => o && o.timeZone)?.timeZone || null;
    if (zone) setTz(zone);
  }, [api, months]);
  useEffect(() => { if (api.ready) void read().catch((e) => setError(e)); }, [api.ready, read]);
  return { rows, tz, read, error };
}
