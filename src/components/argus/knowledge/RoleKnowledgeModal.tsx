// RoleKnowledgePanel — a role's Playbook and Learnings (scope
// SCOPE_AGENT_KNOWLEDGE_AND_LEARNING_2026-10-26 §3.3): the Playbook and
// Learnings tabs of every role's page (ARGUS → Agents → <PRODUCT> - <role>,
// SCOPE_ARGUS_NAVIGATION_2026-10-31), and RoleKnowledgeModal, the same panel
// in a window for Ask ARGUS's "Open the Playbook".
//
//   Playbook   the active playbook, read as a page; Edit saves a new version
//              (PUT /me/team/:role/playbook); the changes ARION proposes, each
//              with its reason, its evidence and the settings it would change,
//              with Approve / Not now (POST …/knowledge/:id/approve | reject);
//              and its History: every version with its date, who made it and
//              who approved it, the reason, and each change as Was / Now (a
//              change asked for in the chat, 27 Oct 2026).
//   Learnings  the active learnings and the proposed ones, the same way: a
//              day or time to try (with the numbers) is one of them.
//
// Every word that names who found or suggested something names the role's own
// agent (knowledgeAgentName: ARION, SPARK, OLIVER...), never a fixed one
// (31 Oct 2026: the card said "ARION found something" on every role).
//
// One read on open (GET /me/team/:role/knowledge) and again after each save
// or decision, so the panel shows what the server holds, never a guess.
import { useCallback, useEffect, useState } from "react";
import { IadmModal } from "../../IadmModal";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { relativeTime } from "../../../lib/team";
import {
  docSourceWords, evidenceLines, historyDate, historyOf, knowledgeAgentName, learningsEmptyWords, proposedHeading, settingsLines, showsWrittenPlaybook, versionLine,
  type KnowledgeDoc, type RoleKnowledge,
} from "../../../lib/agentKnowledge";
import { MarkdownView } from "./MarkdownView";

export type KnowledgeTab = "playbook" | "learnings";

export function ProposedChange({ doc, kind, agentName, role, busy, onDecide }: {
  doc: KnowledgeDoc;
  kind: KnowledgeTab;
  /** The role (its own words for a day or time: SPARK's "Send day"). */
  role?: string;
  /** The role's own agent (knowledgeAgentName). */
  agentName: string;
  busy: boolean;
  onDecide: (which: "approve" | "reject") => void;
}) {
  const [showBody, setShowBody] = useState(kind === "learnings");
  const evidence = evidenceLines(doc.evidence);
  const settings = settingsLines(doc.settings, role);
  return (
    <div className="rounded-lg bg-amber-50 p-3 text-xs ring-1 ring-amber-200" data-proposed-doc={doc.document_id}>
      <p className="font-bold text-amber-900" data-proposed-heading>{proposedHeading(kind, agentName)}</p>
      {doc.reason && <p className="mt-1 text-slate-800" data-proposed-reason>{doc.reason}</p>}
      {evidence.length > 0 && (
        <div className="mt-1" data-proposed-evidence>
          <span className="font-semibold text-slate-800">What it is based on</span>
          <ul className="mt-0.5 list-disc pl-5 text-slate-700">{evidence.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      )}
      {settings.length > 0 && (
        <div className="mt-1" data-proposed-settings>
          <span className="font-semibold text-slate-800">Settings it would change</span>
          <ul className="mt-0.5 list-disc pl-5 text-slate-700">{settings.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      )}
      {doc.body_md.trim() && (
        <>
          <button type="button" onClick={() => setShowBody((s) => !s)} className="mt-1 text-[11px] font-semibold text-amber-900 underline">
            {showBody ? "Hide the words" : kind === "playbook" ? "Read the new playbook" : "Read it"}
          </button>
          {showBody && <div className="mt-1 max-h-72 overflow-y-auto rounded bg-white p-3 ring-1 ring-amber-100"><MarkdownView markdown={doc.body_md} /></div>}
        </>
      )}
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={busy} onClick={() => onDecide("approve")} className="rounded bg-blue-600 px-2.5 py-1 font-semibold text-white disabled:opacity-40" data-decide="approve">Approve</button>
        <button type="button" disabled={busy} onClick={() => onDecide("reject")} className="rounded border border-slate-300 bg-white px-2.5 py-1 disabled:opacity-40" data-decide="reject">Not now</button>
      </div>
    </div>
  );
}

export function RoleKnowledgePanel({ role, roleName, tab, onNotice }: {
  role: string;
  roleName: string;
  tab: KnowledgeTab;
  onNotice?: (words: string) => void;
}) {
  const api = useAgentKnowledge();
  const agentName = knowledgeAgentName(role);
  const [data, setData] = useState<RoleKnowledge | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // A new tab starts with no old message.
  useEffect(() => { setSaid(null); setError(null); }, [tab]);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setData(await api.knowledge(role));
    } catch (err) {
      setLoadError(`We couldn't load this just now. ${apiErrorMessage(err)}`);
    }
  }, [api, role]);

  useEffect(() => {
    if (!api.ready) return;
    void load();
  }, [api.ready, load]);

  const saveEdit = async (draft: string): Promise<boolean> => {
    setBusy(true); setError(null); setSaid(null);
    try {
      await api.savePlaybook(role, draft);
      setSaid(`Saved as a new version. ${agentName} uses it from its next piece of work.`);
      onNotice?.(`${roleName}: the Playbook is saved.`);
      await load();
      return true;
    } catch (err) {
      setError(`Not saved. ${apiErrorMessage(err)}`);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const decide = async (doc: KnowledgeDoc, which: "approve" | "reject") => {
    setBusy(true); setError(null); setSaid(null);
    try {
      await api.decide(role, doc.document_id, which);
      setSaid(which === "approve" ? "Approved. It is in use now." : `Left as it was. ${agentName} won't use that change.`);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <RoleKnowledgeView
      role={role} roleName={roleName} tab={tab} data={data} loadError={loadError} error={error} said={said} busy={busy}
      onRetry={() => void load()} onSave={saveEdit} onDecide={(doc, w) => void decide(doc, w)} onEditStart={() => setSaid(null)}
    />
  );
}

// What the panel shows, from what the server holds (no reads of its own, so
// the tests draw it for every role). Every role (31 Oct 2026,
// SCOPE_ARGUS_NAVIGATION: every role page has Playbook and Learnings):
//   Playbook   the written Playbook when the role has one, or when its agent
//              reads one before it works (lib/agentKnowledge.ts
//              showsWrittenPlaybook: Edit / Write one); otherwise the job
//              description's steps under it (RoleSteps) are the role's
//              Playbook, and only a suggested change and the History show here.
//   Learnings  the active learnings, the suggestions (Approve / Not now) and
//              the History, on every role.
export function RoleKnowledgeView({ role, roleName, tab, data, loadError, error, said, busy, onRetry, onSave, onDecide, onEditStart }: {
  role: string;
  roleName: string;
  tab: KnowledgeTab;
  data: RoleKnowledge | null;
  loadError: string | null;
  error: string | null;
  said: string | null;
  busy: boolean;
  onRetry: () => void;
  onSave: (draft: string) => Promise<boolean>;
  onDecide: (doc: KnowledgeDoc, which: "approve" | "reject") => void;
  onEditStart?: () => void;
}) {
  const agentName = knowledgeAgentName(role);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  // A new tab starts out of the editor.
  useEffect(() => { setEditing(false); }, [tab]);

  const saveEdit = async () => {
    if (await onSave(draft)) setEditing(false);
  };

  const kind = tab === "playbook" ? data?.playbook : data?.learnings;
  const active = kind?.active || null;

  return (
    <div className="space-y-4" data-knowledge-panel={tab}>

        {loadError && (
          <div className="flex flex-wrap items-center gap-2 rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">
            <span className="flex-1">{loadError}</span>
            <button type="button" onClick={onRetry} className="rounded border border-rose-300 px-2 py-0.5 font-semibold">Try again</button>
          </div>
        )}
        {error && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{error}</p>}
        {said && <p className="rounded bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200" role="status">{said}</p>}
        {!data && !loadError && <p className="text-xs text-slate-500">Loading…</p>}

        {data && kind && kind.proposed.length > 0 && (
          <div className="space-y-2" data-proposed-list>
            {kind.proposed.map((doc) => (
              <ProposedChange key={doc.document_id} doc={doc} kind={tab} agentName={agentName} role={role} busy={busy} onDecide={(w) => onDecide(doc, w)} />
            ))}
          </div>
        )}

        {data && tab === "playbook" && showsWrittenPlaybook(role, active) && (
          <section data-playbook-active>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{agentName}&rsquo;s Playbook for this job</h3>
                <p className="text-[11px] text-slate-600" data-playbook-about data-tour="playbook-about">
                  This is {agentName}&rsquo;s knowledge base for {roleName}: the steps, rules and settings it follows every time it works for you.
                  Change anything you like. {agentName} follows the new version from its next piece of work.
                </p>
                {active && (
                  <p className="text-[11px] text-slate-500">
                    {active.version != null ? `Version ${active.version}` : "In use"}
                    {active.source ? `, ${docSourceWords(active.source, agentName)}` : ""}
                    {active.created_at && relativeTime(active.created_at) ? ` · ${relativeTime(active.created_at)}` : ""}
                  </p>
                )}
              </div>
              {!editing && (
                <button
                  type="button"
                  onClick={() => { setDraft(active?.body_md || ""); setEditing(true); onEditStart?.(); }}
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                  data-playbook-edit
                >{active ? "Edit" : "Write one"}</button>
              )}
            </div>
            <div className="mt-2">
              {editing ? (
                <div className="space-y-2">
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={18} className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-[11px]" aria-label="Playbook" />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void saveEdit()} disabled={busy || !draft.trim()} className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">{busy ? "Saving…" : "Save"}</button>
                    <button type="button" onClick={() => setEditing(false)} disabled={busy} className="rounded border border-slate-300 px-3 py-1.5 text-xs">Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                  <MarkdownView markdown={active?.body_md} empty="Nothing written yet. Use How it learns your business at the top of the page, or write it here." />
                </div>
              )}
            </div>
          </section>
        )}

        {data && tab === "learnings" && (
          <section data-learnings-active>
            <h3 className="text-sm font-bold text-slate-900">What {agentName} has learned</h3>
            <div className="mt-2 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
              <MarkdownView
                markdown={active?.body_md}
                empty={learningsEmptyWords(role, agentName)}
              />
            </div>
          </section>
        )}

        {data && historyOf(data.history, tab).length > 0 && (
          <section data-playbook-versions>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">History</h3>
            <ul className="mt-1 divide-y divide-slate-100 text-xs">
              {historyOf(data.history, tab).map((h, i) => (
                <li key={`${h.document_id || h.version}-${i}`} className="py-1.5" data-history-version={h.version ?? ""}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-slate-800">{versionLine(h, agentName)}</span>
                    <span className="text-[11px] text-slate-500" data-history-date>{historyDate(h.created_at)}</span>
                  </div>
                  <p className="text-[11px] text-slate-600" data-history-who>
                    {h.created_by ? `Made by ${h.created_by}` : "Made"}
                    {h.decided_by ? `, approved by ${h.decided_by}${h.decided_at && historyDate(h.decided_at) ? ` on ${historyDate(h.decided_at)}` : ""}` : ""}
                  </p>
                  {h.reason && <p className="mt-0.5 text-[11px] text-slate-700" data-history-reason>{h.reason}</p>}
                  {h.changes.length > 0 && (
                    <ul className="mt-1 space-y-1" data-history-changes>
                      {h.changes.map((c, j) => (
                        <li key={j} className="rounded bg-slate-50 px-2 py-1 text-[11px] ring-1 ring-slate-200">
                          <span className="block text-slate-500"><span className="font-semibold">Was:</span> {c.was || "(not in the Playbook)"}</span>
                          <span className="block text-slate-800"><span className="font-semibold">Now:</span> {c.now || "(taken out)"}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
    </div>
  );
}


/** The Playbook and Learnings in a window (Ask ARGUS's "Open the Playbook"); the role page shows the panel in its tabs. */
export function RoleKnowledgeModal({ role, roleName, initialTab, onClose, onNotice }: {
  role: string;
  roleName: string;
  initialTab: KnowledgeTab;
  onClose: () => void;
  onNotice?: (words: string) => void;
}) {
  const [tab, setTab] = useState<KnowledgeTab>(initialTab);
  return (
    <IadmModal open onClose={onClose} product="argus" eyebrow={`ARGUS · ${knowledgeAgentName(role)} · ${roleName}`} title={`${roleName}: ${tab === "playbook" ? "Playbook" : "What I've learned"}`} size="info">
      <div className="space-y-4 p-1">
        <div className="flex gap-2" role="tablist">
          {(["playbook", "learnings"] as const).map((t) => (
            <button
              key={t} type="button" role="tab" aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-lg border px-3 py-1 text-[13px] font-semibold ${tab === t ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700"}`}
            >{t === "playbook" ? "Playbook" : "What I've learned"}</button>
          ))}
        </div>
        <RoleKnowledgePanel role={role} roleName={roleName} tab={tab} onNotice={onNotice} />
      </div>
    </IadmModal>
  );
}

export default RoleKnowledgeModal;
