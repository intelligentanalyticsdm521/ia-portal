// LeadTagsField - tags on a person still in the Lead Inbox, in the lead window
// (21 Oct 2026, the Call list build). They live on the lead itself until it
// moves to contacts (then they go with it onto the contact).
//
//   POST   /api/v1/leads/:id/tags { name }
//   DELETE /api/v1/leads/:id/tags/:name
import { useEffect, useState } from "react";
import { Tag as TagIcon, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";

/** The names in a lead's auto_tags_json. PURE. */
export function leadTagList(raw: unknown): string[] {
  let v = raw;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { v = null; } }
  return Array.isArray(v) ? v.map((t) => String(t ?? "").trim()).filter(Boolean) : [];
}

interface Props {
  leadId: number;
  tags: unknown;
  onChanged?: () => void;
}

export function LeadTagsField({ leadId, tags, onChanged }: Props) {
  const { post, del } = useSparkApi();
  const [list, setList] = useState<string[]>(() => leadTagList(tags));
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setList(leadTagList(tags)); }, [tags]);

  async function add() {
    const n = name.trim();
    if (!n) return;
    setBusy(true); setErr(null);
    try {
      const r = await post<{ data?: { tags?: string[] } }>(`/api/v1/leads/${leadId}/tags`, { name: n });
      if (r?.data?.tags) setList(r.data.tags);
      setName("");
      onChanged?.();
    } catch (e) { setErr(`That tag was not saved. ${apiErrorMessage(e)}`); }
    finally { setBusy(false); }
  }

  async function remove(t: string) {
    setBusy(true); setErr(null);
    try {
      const r = await del<{ data?: { tags?: string[] } }>(`/api/v1/leads/${leadId}/tags/${encodeURIComponent(t)}`);
      setList(r?.data?.tags ?? list.filter((x) => x !== t));
      onChanged?.();
    } catch (e) { setErr(`That tag was not taken off. ${apiErrorMessage(e)}`); }
    finally { setBusy(false); }
  }

  return (
    <div data-lead-tags>
      <h3 className="mb-2 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        <TagIcon className="h-3 w-3" /> Tags
      </h3>
      <div className="flex flex-wrap items-center gap-1.5">
        {list.length === 0 && <span className="text-xs text-slate-500">No tags yet.</span>}
        {list.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700" data-lead-tag={t}>
            {t}
            <button type="button" aria-label={`Take off ${t}`} title={`Take off ${t}`} disabled={busy} onClick={() => void remove(t)} className="text-slate-400 hover:text-rose-600">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void add(); } }}
          placeholder="Add a tag"
          aria-label="Add a tag"
          maxLength={100}
          className="w-32 rounded border border-slate-300 px-2 py-0.5 text-xs"
          data-lead-tag-input
        />
        <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" disabled={busy || !name.trim()} onClick={() => void add()}>Add</button>
      </div>
      {err && <div role="alert" className="mt-1 text-[11px] text-rose-700">{err}</div>}
    </div>
  );
}

export default LeadTagsField;
