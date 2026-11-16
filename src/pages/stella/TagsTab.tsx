// TagsTab — STELLA > Ledger > Transactions > Tags.
//
// 23 Oct 2026 (Brandon: "TAGS need a proper home — they can't sit alone in
// STELLA's menu"). A STELLA tag (stella.tag, stella.tag_assignment) labels a
// money record: a transaction, a vendor or customer, an account, a document, a
// mileage trip or a materials line. They are STELLA's own (SPARK's contact tags
// and OLIVER's are different things), so they live with the transactions they
// mostly label: this tab of the Transactions page, and a Tags line in a
// transaction's own window (TransactionTags) to add and remove them. It was a
// page of its own (dbmanager/TagsPage) on a menu row of its own; that row is
// gone and its address opens this tab (stella/stellaNavMap).
//
// What each tag is ON matters more than the list, so "See where" names each
// row in words (GET /db-manager/tag-assignments: target_kind, target_label).
// Deleting a tag removes it from every row, and the confirm says so.
import { useCallback, useEffect, useState } from "react";
import { Tag as TagIcon, Trash2, Plus } from "lucide-react";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { useStellaApi } from "../../hooks/useStellaApi";
import {
  DbCard, DbError, DbLoading, DbButton, DbInput, DbField, DbEmpty,
  DbNotice, useNotice, Pill, DbModal, DbTable,
} from "./dbmanager/DbManagerKit";

export type StellaTag = {
  tag_id: string; name: string; color: string | null; scope: string | null;
  assigned_count: number; created_at: string;
};
export type TagAssignment = {
  tag_assignment_id: string; tag_id: string; target_schema: string;
  target_table: string; target_id: string; tag_name: string; tag_color: string | null;
  target_type?: string | null; target_kind?: string | null; target_label?: string | null;
};

/** The API the tab and the transaction window share (oliver-api routes/stellaDbManager.js). */
export const TAG_ROUTES = {
  tags: "/db-manager/tags",
  assignments: "/db-manager/tag-assignments",
} as const;

export function StellaTagsTab() {
  const api = useStellaApi();
  const [tags, setTags] = useState<StellaTag[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, showNotice] = useNotice();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(STELLA_RASPBERRY);
  const [busy, setBusy] = useState(false);
  const [inspect, setInspect] = useState<StellaTag | null>(null);
  const [assignments, setAssignments] = useState<TagAssignment[] | null>(null);

  const load = useCallback(() => {
    if (!api.ready) return;
    api.get<StellaTag[]>(TAG_ROUTES.tags).then(setTags).catch(setError);
  }, [api]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!inspect || !api.ready) { setAssignments(null); return; }
    api.get<TagAssignment[]>(TAG_ROUTES.assignments)
      .then((rows) => setAssignments(rows.filter((a) => a.tag_id === inspect.tag_id)))
      .catch(setError);
  }, [inspect, api]);

  async function create() {
    if (!name.trim()) return;
    setBusy(true); setError(null);
    try {
      await api.post<StellaTag>(TAG_ROUTES.tags, { name: name.trim(), color });
      showNotice(`Tag “${name.trim()}” is ready. Open a transaction and add it under Tags.`);
      setName(""); setCreating(false); load();
    } catch (e) { setError(e); } finally { setBusy(false); }
  }

  async function remove(t: StellaTag) {
    const extra = t.assigned_count > 0
      ? ` It is on ${t.assigned_count} record${t.assigned_count === 1 ? "" : "s"} now, and will be taken off ${t.assigned_count === 1 ? "it" : "them"}.`
      : "";
    if (!window.confirm(`Delete the tag “${t.name}”?${extra}`)) return;
    setBusy(true); setError(null);
    try {
      await api.del(`${TAG_ROUTES.tags}/${t.tag_id}`);
      showNotice(`Deleted “${t.name}”.`);
      setInspect(null); load();
    } catch (e) { setError(e); } finally { setBusy(false); }
  }

  async function unassign(a: TagAssignment) {
    setBusy(true);
    try {
      await api.del(`${TAG_ROUTES.assignments}/${a.tag_assignment_id}`);
      setAssignments((prev) => prev?.filter((x) => x.tag_assignment_id !== a.tag_assignment_id) ?? null);
      load();
    } catch (e) { setError(e); } finally { setBusy(false); }
  }

  return (
    <div data-tour="stella-txn-tags">
      <DbNotice text={notice} />
      <DbError error={error} />

      <DbCard
        title="Tags"
        actions={<DbButton onClick={() => setCreating(true)}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Plus size={13} /> New tag</span>
        </DbButton>}
      >
        <div style={{ fontSize: 11, color: "#5A7A8A", marginBottom: 12 }}>
          A tag groups money by something your categories don't: a property, a crew, a grant, a season.
          Add one to a transaction from the transaction itself (click it, then Tags); filter and report on it in IDA Visual Analytics & Custom Reports (Custom Software).
        </div>
        {!tags ? (error ? null : <DbLoading />) : tags.length === 0 ? (
          <DbEmpty
            title="No tags yet"
            reason="Make one with New tag, then open a transaction and add it under Tags."
          />
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {tags.map((t) => (
              <div key={t.tag_id} data-tag-row={t.name} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                border: `1px solid ${STELLA_PETAL}`, borderRadius: 8,
              }}>
                <span style={{
                  width: 12, height: 12, borderRadius: 3, flexShrink: 0,
                  background: t.color || STELLA_RASPBERRY,
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#0B1C24" }}>{t.name}</div>
                </div>
                <Pill tone={t.assigned_count ? "brand" : "neutral"}>
                  on {t.assigned_count} {t.assigned_count === 1 ? "record" : "records"}
                </Pill>
                <DbButton variant="ghost" onClick={() => setInspect(t)}>See where</DbButton>
                <DbButton variant="danger" onClick={() => remove(t)} disabled={busy} title="Delete tag">
                  <Trash2 size={13} />
                </DbButton>
              </div>
            ))}
          </div>
        )}
      </DbCard>

      {creating && (
        <DbModal title="New tag" onClose={() => setCreating(false)} width={420}>
          <div style={{ display: "grid", gap: 12 }}>
            <DbField label="Name">
              <DbInput
                value={name} autoFocus maxLength={120}
                placeholder="e.g. Grant: Community Fund"
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") create(); }}
              />
            </DbField>
            <DbField label="Color">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                style={{ width: 60, height: 32, border: `1px solid ${STELLA_PETAL}`, borderRadius: 7, background: "#fff" }} />
            </DbField>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <DbButton onClick={create} disabled={busy || !name.trim()}>{busy ? "Saving…" : "Create tag"}</DbButton>
              <DbButton variant="ghost" onClick={() => setCreating(false)}>Cancel</DbButton>
            </div>
          </div>
        </DbModal>
      )}

      {inspect && (
        <DbModal title={`“${inspect.name}” is on…`} onClose={() => setInspect(null)} width={620}>
          {!assignments ? <DbLoading /> : assignments.length === 0 ? (
            <DbEmpty
              title="Not on anything yet"
              reason="Open a transaction and add this tag under Tags."
            />
          ) : (
            <DbTable
              columns={[
                { key: "kind", label: "Kind" },
                { key: "label", label: "Record" },
                { key: "action", label: "" },
              ]}
              rows={assignments.map((a) => ({
                ...a,
                kind: <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <TagIcon size={11} color={a.tag_color || STELLA_RASPBERRY} />
                  {a.target_kind || a.target_table.replace(/[[\]]/g, "")}
                </span>,
                label: a.target_label || "A record that is no longer there",
                action: <DbButton variant="ghost" onClick={() => unassign(a)} disabled={busy}>Take off</DbButton>,
              })) as never}
            />
          )}
        </DbModal>
      )}
    </div>
  );
}

/**
 * TransactionTags — the Tags line of a transaction's own window: its tags as
 * chips (× takes one off) and a picker of this business's tags to add one. A
 * plan without tags, or a read that fails, shows nothing rather than an error
 * inside someone else's window.
 */
export function TransactionTags({ transactionId }: { transactionId: string }) {
  const api = useStellaApi();
  const [tags, setTags] = useState<StellaTag[] | null>(null);
  const [mine, setMine] = useState<TagAssignment[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!api.ready || !transactionId) return;
    Promise.all([
      api.get<StellaTag[]>(TAG_ROUTES.tags),
      api.get<TagAssignment[]>(`${TAG_ROUTES.assignments}?target_type=transaction&target_id=${encodeURIComponent(transactionId)}`),
    ]).then(([t, a]) => { setTags(t || []); setMine(a || []); })
      .catch(() => { setTags(null); setMine(null); });
  }, [api, transactionId]);
  useEffect(() => { load(); }, [load]);

  if (!tags || !mine) return null;
  const onIds = new Set(mine.map((a) => a.tag_id));
  const available = tags.filter((t) => !onIds.has(t.tag_id));

  async function add(tagId: string) {
    if (!tagId) return;
    setBusy(true); setErr(null);
    try {
      await api.post(TAG_ROUTES.assignments, { tag_id: tagId, target_type: "transaction", target_id: transactionId });
      load();
    } catch (e) { setErr(e instanceof Error ? e.message : "The tag wasn't added. Try again."); } finally { setBusy(false); }
  }
  async function takeOff(a: TagAssignment) {
    setBusy(true); setErr(null);
    try {
      await api.del(`${TAG_ROUTES.assignments}/${a.tag_assignment_id}`);
      load();
    } catch (e) { setErr(e instanceof Error ? e.message : "The tag wasn't taken off. Try again."); } finally { setBusy(false); }
  }

  return (
    <div data-txn-tags style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
      {mine.map((a) => (
        <span key={a.tag_assignment_id} data-txn-tag={a.tag_name} style={{
          display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 4px 2px 8px", borderRadius: 99,
          fontSize: 11, fontWeight: 600, background: "#FDF1F7", color: "#0B1C24", border: `1px solid ${a.tag_color || STELLA_RASPBERRY}`,
        }}>
          <TagIcon size={10} color={a.tag_color || STELLA_RASPBERRY} />
          {a.tag_name}
          <button type="button" aria-label={`Take ${a.tag_name} off`} disabled={busy} onClick={() => takeOff(a)}
            style={{ border: 0, background: "transparent", cursor: "pointer", color: "#5A7A8A", fontSize: 13, lineHeight: 1, padding: "0 3px" }}>×</button>
        </span>
      ))}
      {available.length > 0 ? (
        <select aria-label="Add a tag" disabled={busy} value="" onChange={(e) => add(e.target.value)}
          style={{ fontSize: 11, padding: "3px 6px", border: `1px solid ${STELLA_PETAL}`, borderRadius: 6, background: "#fff", color: "#0B1C24" }}>
          <option value="">+ Add a tag…</option>
          {available.map((t) => <option key={t.tag_id} value={t.tag_id}>{t.name}</option>)}
        </select>
      ) : tags.length === 0 ? (
        <span style={{ fontSize: 11, color: "#94A3B8" }}>No tags yet. Make them on Transactions › Tags.</span>
      ) : null}
      {err && <span role="alert" style={{ fontSize: 11, color: "#991B1B" }}>{err}</span>}
    </div>
  );
}
