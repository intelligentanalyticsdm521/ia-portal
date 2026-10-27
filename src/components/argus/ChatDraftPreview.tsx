// ChatDraftPreview — the same DraftPreview the Needs you card draws, inside the
// ARGUS AI chat's draft card (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT
// 2026-10-27 §6.5), with "Open in the builder" opening the same DraftEditor.
//
// Only for a draft that carries the product's id (draft.refs) and a role whose
// work has a preview. The draft's full row (captions per channel, the picture,
// the preview link) is read from that product's waiting list, once per product
// for every draft card on the page; until it arrives, or when the draft is no
// longer waiting, the preview is drawn from the draft's own words.
import { useEffect, useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import type { Draft } from "../../lib/askArgus";
import { chatPreviewKind, draftView, type DraftView } from "../../lib/draftPreview";
import { WAITING_PATHS, type NeedsSource } from "../../lib/team";
import type { AgentActivityPayload, AgentActivityRow } from "../agents/types";
import { useArionTeam } from "../../hooks/useTeam";
import { useSparkApi } from "../../hooks/useSparkApi";
import { DraftPreview } from "./team/DraftPreview";
import { DraftEditor } from "./team/DraftEditor";
import { useMockupBrand } from "../../hooks/useMockupBrand";

export const NOT_SAVED_IN_CHAT_WORDS = "This draft can't be saved from the chat yet. Change it in Needs you, where your changes go with Approve.";

// One read per product for every draft card on screen, kept a minute.
const cache = new Map<NeedsSource, { at: number; rows: Promise<AgentActivityRow[]> }>();
function waitingRows(source: NeedsSource, load: () => Promise<AgentActivityRow[]>, fresh = false): Promise<AgentActivityRow[]> {
  const hit = cache.get(source);
  if (!fresh && hit && Date.now() - hit.at < 60_000) return hit.rows;
  const rows = load().catch(() => [] as AgentActivityRow[]);
  cache.set(source, { at: Date.now(), rows });
  return rows;
}

export function ChatDraftPreview({ draft }: { draft: Draft }) {
  const kind = chatPreviewKind(draft);
  const ref = draft.refs?.[0] || null;
  const source: NeedsSource | null = draft.role_key?.startsWith("arion.") ? "arion" : draft.role_key?.startsWith("spark.") ? "spark" : null;
  const arion = useArionTeam();
  const spark = useSparkApi();
  const brand = useMockupBrand();
  const [row, setRow] = useState<AgentActivityRow | null>(null);
  const [building, setBuilding] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [said, setSaid] = useState<string | null>(null);
  const ready = source === "arion" ? arion.ready : spark.ready;

  useEffect(() => {
    if (!kind || !ref || !source || !ready) return;
    let live = true;
    const load = source === "arion"
      ? () => arion.waiting()
      : async () => (await spark.get<{ data: AgentActivityPayload }>(WAITING_PATHS.spark)).data?.rows || [];
    void waitingRows(source, load, refreshKey > 0).then((rows) => {
      if (live) setRow(rows.find((r) => String(r.id) === String(ref)) || null);
    });
    return () => { live = false; };
  }, [kind, ref, source, ready, arion, spark, refreshKey]);

  // The draft's own words, when its row is not (or no longer) in the waiting list.
  const view: DraftView = useMemo(
    () => (row ? draftView(row) : draftView({ id: ref || "", detail: { title: draft.title, subject: draft.title, body: draft.text } })),
    [row, ref, draft.title, draft.text],
  );
  if (!kind || !ref) return null;
  return (
    <div className="space-y-1.5" data-chat-draft-preview>
      <DraftPreview kind={kind} view={view} brand={brand} refreshKey={refreshKey} loadPreview={source === "arion" ? (p) => arion.post(p, {}) : undefined} />
      {row && (
        <button type="button" onClick={() => setBuilding(true)} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50" data-open-builder>
          <Pencil className="h-3 w-3" />Open in the builder
        </button>
      )}
      {said && <p className={`text-[11px] ${said === NOT_SAVED_IN_CHAT_WORDS ? "text-rose-700" : "text-emerald-800"}`} role="status">{said}</p>}
      {building && row && (
        <DraftEditor kind={kind} view={view} brand={brand} onClose={() => setBuilding(false)}
          onSaved={(s) => {
            // The chat's yes carries no edits, so a change with no edit route has nowhere to wait here.
            setSaid(s.saved ? s.words : NOT_SAVED_IN_CHAT_WORDS);
            setBuilding(false);
            setRefreshKey((k) => k + 1);
          }} />
      )}
    </div>
  );
}

export default ChatDraftPreview;
