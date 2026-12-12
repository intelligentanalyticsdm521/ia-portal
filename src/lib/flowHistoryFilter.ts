// Workflows > History: find a run by words, status or day (Codex, 8 Dec 2026: "no date filter or search").
// PURE: the list the page already read is narrowed; nothing is asked of the server.
import { runSubjectWords, runStatusWords, type FlowRun, type FlowRef } from "./flowDefinition";

export type HistoryRun = FlowRun & { flow: FlowRef };
export interface HistoryFilter { text: string; status: string; from: string; to: string }
export const NO_HISTORY_FILTER: HistoryFilter = { text: "", status: "", from: "", to: "" };

function dayOf(r: HistoryRun): string {
  const n = Date.parse(r.ended_at || r.entered_at || "");
  if (Number.isNaN(n)) return "";
  const d = new Date(n);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Keep the runs that match every box that is filled in: words in the workflow's name, status (failed, done...), and an on-or-after / on-or-before day (YYYY-MM-DD, the day box's value). */
export function filterFlowHistory(rows: HistoryRun[], f: HistoryFilter): HistoryRun[] {
  const text = f.text.trim().toLowerCase();
  return rows.filter((r) => {
    if (f.status && r.status !== f.status) return false;
    if (f.from || f.to) {
      const d = dayOf(r);
      if (!d) return false;
      if (f.from && d < f.from) return false;
      if (f.to && d > f.to) return false;
    }
    if (text && !`${r.flow.name} ${runSubjectWords(r) ?? ""} ${runStatusWords(r.status)} ${r.end_reason ?? ""}`.toLowerCase().includes(text)) return false;
    return true;
  });
}
