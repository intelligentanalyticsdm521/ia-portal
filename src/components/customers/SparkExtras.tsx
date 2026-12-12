// SparkExtras — "For SPARK", the colored box at the bottom of the shared add drawer
// (scope 3.5, approved Question 5): Lifecycle status (starts at Lead), Tags, Add to
// lists, and the Marketing emails switch New contact has today (Gate D row 9).
// Saving from SPARK makes a contact; it is not an OLIVER customer until work is quoted.
import { useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { stageLabel } from "../../lib/lifecycleStages";
import { addInputCls, addLabelCls, addGroupHeadCls } from "./ContactPointRows";
import { listPickerMatches, listPickerMore } from "../../lib/customers/listPicker";
import type { AddCustomerState } from "../../lib/customers/addCustomerModel";

interface ListRow { id: number; name: string }

export function SparkExtras({ state, onChange, accent, accentBg }: {
  state: AddCustomerState; onChange: (patch: Partial<AddCustomerState>) => void; accent: string; accentBg: string;
}) {
  const { get, ready } = useSparkApi();
  const [stages, setStages] = useState<string[]>(["lead", "prospect", "customer"]);
  const [lists, setLists] = useState<ListRow[]>([]);
  const [tagText, setTagText] = useState("");
  const [listQuery, setListQuery] = useState("");

  useEffect(() => {
    if (!ready) return;
    let live = true;
    get<{ data: { stages: string[] } }>("/api/v1/lifecycle/preset")
      .then((r) => { if (live && r?.data?.stages?.length) setStages(r.data.stages); })
      .catch(() => { /* the three basic statuses stay */ });
    get<{ data: ListRow[] }>("/api/v1/lists")
      .then((r) => { if (live) setLists((r?.data || []).map((l) => ({ id: l.id, name: l.name }))); })
      .catch(() => { /* no lists to offer */ });
    return () => { live = false; };
  }, [get, ready]);

  const addTag = () => {
    const name = tagText.trim();
    if (!name) return;
    if (!state.tags.some((x) => x.toLowerCase() === name.toLowerCase())) onChange({ tags: [...state.tags, name] });
    setTagText("");
  };
  const toggleList = (id: number) =>
    onChange({ listIds: state.listIds.includes(id) ? state.listIds.filter((x) => x !== id) : [...state.listIds, id] });

  return (
    <div className="flex flex-col gap-2 rounded-[10px] border p-2.5" style={{ borderColor: accent, background: accentBg }} data-testid="add-spark-extras">
      <div className={addGroupHeadCls} style={{ color: accent }}>
        <span>For SPARK</span>
        <span className="rounded px-2 py-px text-[11.5px] font-extrabold tracking-wider text-white" style={{ background: accent }}>SPARK</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className={addLabelCls}>Lifecycle status
          <select className={addInputCls} data-testid="add-lifecycle" value={state.lifecycleStage} onChange={(e) => onChange({ lifecycleStage: e.target.value })}>
            {stages.map((s) => <option key={s} value={s}>{stageLabel(s)}</option>)}
          </select>
        </label>
        <label className={addLabelCls}>Tags
          <input className={addInputCls} data-testid="add-tags" placeholder="Type to add a tag" value={tagText}
            onChange={(e) => setTagText(e.target.value)} onBlur={addTag}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); } }} />
        </label>
      </div>
      {state.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {state.tags.map((name) => (
            <button key={name} type="button" title="Remove this tag" onClick={() => onChange({ tags: state.tags.filter((x) => x !== name) })}
              className="rounded-full border px-2.5 py-0.5 text-[12px] text-white" style={{ background: accent, borderColor: accent }}>
              {name} &times;
            </button>
          ))}
        </div>
      )}
      <div>
        <div className="mb-1 text-[12px] font-semibold text-slate-500">Add to lists</div>
        {lists.length === 0 ? (
          <div className="text-[12px] text-slate-500">You have no lists yet. Make one under SPARK &gt; Contacts &gt; Lists.</div>
        ) : (
          <div data-testid="add-lists">
            {state.listIds.length > 0 && (
              <div className="mb-1.5 flex flex-wrap gap-1.5" data-testid="add-lists-chips">
                {state.listIds.map((id) => {
                  const l = lists.find((x) => x.id === id);
                  return (
                    <button key={id} type="button" title="Remove this list" onClick={() => toggleList(id)}
                      className="rounded-full border px-2.5 py-0.5 text-[12px] text-white" style={{ background: accent, borderColor: accent }}>
                      {l ? l.name : `List ${id}`} &times;
                    </button>
                  );
                })}
              </div>
            )}
            <input className={addInputCls} data-testid="add-lists-search" placeholder="Search your lists" value={listQuery}
              aria-label="Search your lists" onChange={(e) => setListQuery(e.target.value)} />
            {(() => {
              const { shown, more } = listPickerMatches(lists, listQuery, state.listIds);
              if (!shown.length) return <div className="mt-1 text-[12px] text-slate-500">{listQuery.trim() ? "No list matches that." : "Every list is picked."}</div>;
              return (
                <div className="mt-1.5 flex flex-wrap gap-1.5" data-testid="add-lists-matches">
                  {shown.map((l) => (
                    <button key={l.id} type="button" aria-pressed={false} onClick={() => { toggleList(l.id); setListQuery(""); }}
                      className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-[12px] text-slate-900">
                      {l.name}
                    </button>
                  ))}
                  {more > 0 && <span className="self-center text-[11.5px] text-slate-500">{listPickerMore(more)}</span>}
                </div>
              );
            })()}
          </div>
        )}
      </div>
      <label className={addLabelCls}>Notes
        <textarea className={addInputCls} data-testid="add-notes" rows={3} maxLength={4000} placeholder="Anything worth remembering about this contact"
          value={state.notes} onChange={(e) => onChange({ notes: e.target.value })} />
        <span className="text-[11px] font-normal text-slate-500">Saved with the contact. You will find it on the contact's Notes tab.</span>
      </label>
      <label className="flex items-center justify-between gap-3 text-[12.5px] text-slate-800">
        <span>
          <b>Marketing emails</b><br />
          <span className="text-slate-500">
            {state.marketing
              ? "On: campaigns and newsletters can go to this person. Invoices and receipts always go."
              : "Off: no campaigns or newsletters. Invoices and receipts still go."}
          </span>
        </span>
        <input type="checkbox" role="switch" data-testid="new-contact-marketing" checked={state.marketing}
          onChange={(e) => onChange({ marketing: e.target.checked })} className="h-4 w-4" style={{ accentColor: accent }} />
      </label>
    </div>
  );
}
