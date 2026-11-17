/**
 * design/ui/PostsQueryPicker.tsx - the Posts block's Query picker in Website Studio's right panel, as the
 * approved mockup draws it (knowledge-base walks/MOCKUP_POSTS_QUERY_PICKER_2026-11-17.html, Brandon 17 Nov
 * 2026: "mockup approved, go with your recommendations"): Show posts from, Include and Leave out chips with
 * + Add, the pop-up (Both / Categories / Tags, a search box, the website's categories and tags with their post
 * counts, Select all shown, N selected, Cancel / Add selected), A post shows when it has, and the live line.
 * It replaces the typed "Fill from" box. The rules are pure in design/postsQueryPicker.ts.
 */
import { useMemo, useState } from "react";
import { readQuery, writeQuery, type QueryChoice } from "../postsQuery";
import { addPieces, countFor, countLine, landingChoices, pickerItems, pieceName, type PickerTab, type QueryData } from "../postsQueryPicker";
import { field, label, smallBtn } from "./SlotEditors";
import { brandColor } from "../../config/brand";

const chip: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 6, background: "#F1F5F9", borderRadius: 999, padding: "4px 10px", fontSize: 13 };
const hint: React.CSSProperties = { fontSize: 11, color: "#64748B" };
const primary: React.CSSProperties = { ...smallBtn, background: brandColor("#0C4A60"), borderColor: brandColor("#0C4A60"), color: "#fff", fontWeight: 600 };

export interface PostsQueryPickerProps {
  /** The widget's Fill from (latest, landing:<slug>, or an older category:<slug> / tag:<slug>). */
  source: string;
  /** The widget's options (query_include, query_exclude, query_match, and Posts per page and the order for the live line). */
  options: Record<string, unknown>;
  /** The website's landing pages, categories, tags and live posts; null until they are read. */
  data: QueryData | null;
  /** Save a choice: the Fill from and the three Query options, in one step. */
  onChange: (source: string, options: { query_include: string; query_exclude: string; query_match: "any" | "all" }) => void;
  /** The pop-up open on this list as it draws (for the tests' static drawing). */
  initialOpen?: "include" | "exclude" | null;
}

export function PostsQueryPicker({ source, options, data, onChange, initialOpen = null }: PostsQueryPickerProps) {
  const choice = useMemo(() => readQuery(source, options), [source, options]);
  const [open, setOpen] = useState<"include" | "exclude" | null>(initialOpen);
  const put = (c: QueryChoice) => { const w = writeQuery(c); onChange(w.source, w.options); };
  const chips = (which: "include" | "exclude") => {
    const list = choice[which];
    if (!list.length) return <span style={hint}>None</span>;
    return list.map((id) => {
      const name = pieceName(data, id);
      return (
        <span key={id} style={{ ...chip, ...(id.startsWith("tag:") ? { background: "#E0F2FE" } : {}) }} data-piece={id}>
          <b style={{ fontWeight: 600 }}>{name}</b>
          <button type="button" aria-label={`Remove ${name}`} style={{ border: 0, background: "none", color: "#64748B", cursor: "pointer", fontSize: 14, padding: 0 }}
            onClick={() => put({ ...choice, [which]: list.filter((x) => x !== id) })}>×</button>
        </span>
      );
    });
  };
  const n = data ? countFor(data, choice) : null;
  return (
    <div data-testid="posts-query-picker" style={{ display: "grid", gap: 12 }}>
      <label style={label}>Show posts from
        <select style={field} data-testid="posts-query-landing" value={choice.landing} onChange={(e) => put({ ...choice, landing: e.target.value })}>
          {landingChoices(data, choice.landing).map((o) => <option key={o.value || "every"} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      {(["include", "exclude"] as const).map((which) => (
        <div key={which} style={{ display: "grid", gap: 6 }} data-testid={`posts-query-${which}`}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>{which === "include" ? "Include" : "Leave out"}</span>
            <button type="button" style={smallBtn} data-testid={`posts-query-add-${which}`} onClick={() => setOpen(which)}>+ Add</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{chips(which)}</div>
          {which === "include" && <span style={hint}>{choice.landing ? "Empty means every post on the landing page." : "Empty means every post on every landing page."}</span>}
        </div>
      ))}
      <label style={label}>A post shows when it has
        <select style={field} data-testid="posts-query-match" value={choice.match} onChange={(e) => put({ ...choice, match: e.target.value === "all" ? "all" : "any" })}>
          <option value="any">Any of the included pieces</option>
          <option value="all">All of the included pieces</option>
        </select>
      </label>
      {n !== null && <div data-testid="posts-query-count" style={{ background: "#E6F4F1", borderRadius: 8, padding: "10px 12px", fontSize: 13 }}>This page will show about <strong style={{ color: brandColor("#0C4A60") }}>{n} post{n === 1 ? "" : "s"}</strong>{countLine(n, options).replace(/^This page will show about \d+ posts?/, "")}</div>}
      {open && <PiecePopup which={open} data={data} landing={choice.landing} onCancel={() => setOpen(null)}
        onAdd={(ids) => { put({ ...choice, [open]: addPieces(choice[open], ids) }); setOpen(null); }} />}
    </div>
  );
}

/** The pop-up: tick several categories and tags, then Add selected. */
function PiecePopup({ which, data, landing, onCancel, onAdd }: { which: "include" | "exclude"; data: QueryData | null; landing: string; onCancel: () => void; onAdd: (ids: string[]) => void }) {
  const [tab, setTab] = useState<PickerTab>("both");
  const [search, setSearch] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const items = pickerItems(data, landing, tab, search);
  const title = `Add to "${which === "include" ? "Include" : "Leave out"}"`;
  return (
    <div role="dialog" aria-modal="true" aria-label={title} data-testid="posts-query-popup" style={{ position: "fixed", inset: 0, zIndex: 1100, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", border: "1px solid #CBD5E1", borderRadius: 12, boxShadow: "0 10px 30px rgba(0,0,0,.15)", padding: 16, width: "min(520px, 100%)", display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}><strong>{title}</strong><span style={hint}>Tick several, then Add</span></div>
        <div role="group" aria-label="Show" style={{ display: "flex", gap: 4 }}>
          {([["both", "Both"], ["category", "Categories"], ["tag", "Tags"]] as const).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={tab === k} data-testid={`posts-query-tab-${k}`} onClick={() => setTab(k)}
              style={{ ...smallBtn, borderRadius: 999, ...(tab === k ? { background: "#0F1F2A", color: "#fff", borderColor: "#0F1F2A" } : {}) }}>{l}</button>
          ))}
        </div>
        <input type="text" style={field} placeholder="Type to find a category or tag" aria-label="Find a category or tag" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button type="button" style={smallBtn} data-testid="posts-query-all-shown" onClick={() => setSel(addPieces(sel, items.map((i) => i.id)))}>Select all shown</button>
          <span style={hint} data-testid="posts-query-picked">{sel.length} selected</span>
        </div>
        <div style={{ maxHeight: 280, overflow: "auto", border: "1px solid #CBD5E1", borderRadius: 8 }}>
          {items.length ? items.map((i) => (
            <div key={i.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 10px", borderBottom: "1px solid #E2E8F0" }}>
              <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer", minWidth: 0, fontSize: 13 }}>
                <input type="checkbox" checked={sel.includes(i.id)} data-piece={i.id} onChange={(e) => setSel(e.target.checked ? addPieces(sel, [i.id]) : sel.filter((x) => x !== i.id))} />
                <span>{i.name}</span>
                <span style={{ fontSize: 11, color: "#64748B", border: "1px solid #CBD5E1", borderRadius: 4, padding: "0 5px" }}>{i.kind === "category" ? "Category" : "Tag"}</span>
              </label>
              <span style={{ ...hint, fontSize: 12, whiteSpace: "nowrap" }}>{i.posts} post{i.posts === 1 ? "" : "s"}</span>
            </div>
          )) : <div style={{ padding: "8px 10px" }}><span style={hint}>{data ? "Nothing matches." : "Your categories and tags show here once your posts are read."}</span></div>}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" style={smallBtn} data-testid="posts-query-cancel" onClick={onCancel}>Cancel</button>
          <button type="button" style={primary} data-testid="posts-query-add-selected" disabled={!sel.length} onClick={() => onAdd(sel)}>Add selected</button>
        </div>
      </div>
    </div>
  );
}
