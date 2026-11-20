// usePreviewSources - the extra rows a chat preview draws from (D-IDA-NOT-A-REAL-CHAT, 20 Nov 2026): Needs you's
// waiting rows (a blog post's article and cover, a social post's captions and picture) and Social Hub's weeks (a
// reel's MP4), by draft id. Read again only when a draft is written, changed or decided (not on every poll).
import { useEffect, useState } from "react";
import { useArionTeam } from "./useTeam";
import { useAgentKnowledge } from "./useAgentKnowledge";
import { useMockupBrand } from "./useMockupBrand";
import { weeksToRead, type WaitingLike } from "../lib/chatPreview";
import type { PlanItem } from "../lib/agentKnowledge";
import type { WeekDraft } from "../lib/socialHub";

export function usePreviewSources(month: string, drafts: PlanItem[]) {
  const team = useArionTeam();
  const api = useAgentKnowledge();
  const brand = useMockupBrand();
  const [waitingRows, setWaitingRows] = useState<Record<string, WaitingLike>>({});
  const [weekDrafts, setWeekDrafts] = useState<Record<string, WeekDraft>>({});
  const key = drafts.map((d) => `${d.output_id}:${d.draft_status}`).join(",");
  useEffect(() => {
    if (!drafts.length) return;
    let live = true;
    if (team.ready) {
      void team.waiting().then((rows) => {
        if (!live) return;
        const next: Record<string, WaitingLike> = {};
        for (const r of rows as WaitingLike[]) if (r && r.id != null) next[String(r.id).toLowerCase()] = r;
        setWaitingRows(next);
      }).catch(() => undefined);
    }
    if (api.ready) {
      void Promise.all(weeksToRead(month, drafts).map((w) => api.socialWeek(w).catch(() => null))).then((ws) => {
        if (!live) return;
        const next: Record<string, WeekDraft> = {};
        for (const w of ws) for (const d of w?.drafts || []) if (d.outputId) next[d.outputId.toLowerCase()] = d;
        setWeekDrafts(next);
      });
    }
    return () => { live = false; };
  }, [key, team.ready, api.ready, month]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    brand,
    waitingOf: (d: PlanItem) => (d.output_id ? waitingRows[d.output_id.toLowerCase()] || null : null),
    weekOf: (d: PlanItem) => (d.output_id ? weekDrafts[d.output_id.toLowerCase()] || null : null),
    loadPreview: team.ready ? (path: string) => team.post(path, {}) : undefined,
    team,
  };
}
