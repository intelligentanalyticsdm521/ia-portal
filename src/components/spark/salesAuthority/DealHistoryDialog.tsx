// DealHistoryDialog — a deal's history from LUMEN GET /api/v1/deals/:id/events:
// made, every stage move (with the loss or win reason), round robin's
// assignment, and each step of a proposal's manager approval (asked, approved,
// sent back with the note, sent). Read only.
import { useEffect, useState } from "react";
import { SparkDrawer } from "../SparkDrawer";
import { historyWords } from "../../../lib/salesAuthority";

interface Api { get: <T>(path: string) => Promise<T> }
interface DealEvent { id: number; event_type: string; from_value: string | null; to_value: string | null; actor_user_id: string | null; metadata: string | null; occurred_at: string }

function meta(e: DealEvent): Record<string, unknown> {
  try { return e.metadata ? JSON.parse(e.metadata) : {}; } catch { return {}; }
}

/** One line for one row. PURE enough: the stage names come from the board. */
export function eventLine(e: DealEvent, stageName: (id: string | null) => string): string {
  const m = meta(e);
  const own = historyWords(e);
  if (own) return own;
  if (e.event_type === "created") return `Made in ${stageName(e.to_value)}`;
  if (e.event_type === "stage_changed") {
    const status = String(m.status || "");
    const reason = m.reason ? ` (${String(m.reason)})` : "";
    if (status === "won") return `Won${reason}`;
    if (status === "lost") return `Lost${reason}`;
    return `Moved from ${stageName(e.from_value)} to ${String(m.stage_name || stageName(e.to_value))}`;
  }
  return e.event_type.replace(/_/g, " ");
}

export function DealHistoryDialog({ api, deal, stageName, onClose }: {
  api: Api;
  deal: { id: number; title: string };
  stageName: (id: string | null) => string;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<DealEvent[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const get = api.get;
  useEffect(() => {
    get<{ data: DealEvent[] }>(`/api/v1/deals/${deal.id}/events`).then((r) => setRows(r.data || [])).catch(() => setErr("The history could not be read just now."));
  }, [get, deal.id]);
  return (
    <SparkDrawer open onClose={onClose} title="History" subtitle={deal.title}>
      {err && <p className="text-sm text-rose-700">{err}</p>}
      {!rows && !err && <p className="text-sm text-slate-500">Loading…</p>}
      {rows && rows.length === 0 && <p className="text-sm text-slate-500">Nothing has happened on this deal yet.</p>}
      {rows && rows.length > 0 && (
        <ul className="space-y-1.5 text-sm" data-deal-history={deal.id}>
          {rows.map((e) => (
            <li key={e.id} className="flex justify-between gap-3 border-b border-slate-100 pb-1" data-history-event={e.event_type}>
              <span className="text-slate-800">{eventLine(e, stageName)}</span>
              <span className="whitespace-nowrap text-xs text-slate-500">{new Date(e.occurred_at).toLocaleString()}{e.actor_user_id ? ` · ${e.actor_user_id}` : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </SparkDrawer>
  );
}

export default DealHistoryDialog;
