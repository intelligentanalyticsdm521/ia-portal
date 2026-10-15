// OliverMessageTemplatesTab - OLIVER -> Workflow & Automations -> Workflows ->
// Message templates.
//
// The wording of the messages OLIVER's rules send (booking and invoice
// confirmations, reminders, review requests). A business saves its own
// wording; Put back the standard message drops it. Moved here from the deleted
// OliverAutomationsPage (git show 9b47761^) because those rules still send
// until phase 3 turns them into template flows.
import { useCallback, useEffect, useState } from "react";
import { Mail, MessageSquare, Bell } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { Button } from "../ui";
import { TONE } from "../../../config/productTheme";
import { channelWords, listFrom, MERGE_FIELDS, templateName, type MessageTemplate } from "../../../lib/oliverRules";

const idOf = (t: Pick<MessageTemplate, "key" | "channel">) => `${t.key}/${t.channel}`;

export function OliverMessageTemplatesTab() {
  const { get, patch, del, ready } = useOliverApi();
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setTemplates(listFrom<MessageTemplate>(await get<unknown>("/automations/templates"))); }
    catch (e) { setError(`The messages could not be loaded. ${apiErrorMessage(e)}`); }
    finally { setLoading(false); }
  }, [get]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  async function save(t: MessageTemplate, subject: string | null, body: string) {
    setNotice(null);
    try {
      await patch(`/automations/templates/${encodeURIComponent(t.key)}/${encodeURIComponent(t.channel)}`, { subject, body });
      setEditing(null);
      setNotice({ ok: true, text: `"${templateName(t.key)}" (${channelWords(t.channel)}) is saved. Your wording is used from now on.` });
      await load();
    } catch (e) {
      setNotice({ ok: false, text: `"${templateName(t.key)}" was not saved. ${apiErrorMessage(e)}` });
    }
  }

  async function revert(t: MessageTemplate) {
    setNotice(null);
    try {
      await del(`/automations/templates/${encodeURIComponent(t.key)}/${encodeURIComponent(t.channel)}`);
      setNotice({ ok: true, text: `"${templateName(t.key)}" (${channelWords(t.channel)}) is back to the standard message.` });
      await load();
    } catch (e) {
      setNotice({ ok: false, text: `"${templateName(t.key)}" was not put back. ${apiErrorMessage(e)}` });
    }
  }

  return (
    <div className="card" data-oliver-message-templates>
      <div className="mb-3 text-xs text-slate-600">
        The messages your rules send. Change the wording of any of them; your wording is used only for your business.
        Put back the standard message any time.
      </div>
      {notice && (
        <div role={notice.ok ? "status" : "alert"} className={`mb-3 rounded px-3 py-2 text-xs ring-1 ${notice.ok ? `${TONE.ok.box} ${TONE.ok.ring}` : `${TONE.bad.box} ${TONE.bad.ring}`}`}>
          {notice.text}
        </div>
      )}
      {error && (
        <div role="alert" className={`mb-3 flex flex-wrap items-center gap-2 rounded px-3 py-2 text-xs ring-1 ${TONE.bad.box} ${TONE.bad.ring}`}>
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => void load()} className={`rounded border px-2 py-0.5 font-semibold ${TONE.bad.strongBorder}`}>Try again</button>
        </div>
      )}
      {loading && !templates.length && <div className="py-4 text-center text-sm text-slate-500">Loading...</div>}
      {!loading && !error && !templates.length && <div className="py-4 text-xs italic text-slate-500">No messages yet.</div>}
      {templates.map((t) => (
        <TemplateRow key={idOf(t)} tpl={t} isEditing={editing === idOf(t)}
          onEdit={() => { setEditing(idOf(t)); setNotice(null); }}
          onCancel={() => setEditing(null)}
          onSave={(subject, body) => void save(t, subject, body)}
          onRevert={() => void revert(t)} />
      ))}
    </div>
  );
}

function TemplateRow({ tpl, isEditing, onEdit, onCancel, onSave, onRevert }: {
  tpl: MessageTemplate; isEditing: boolean;
  onEdit: () => void; onCancel: () => void;
  onSave: (subject: string | null, body: string) => void; onRevert: () => void;
}) {
  const [draftSubject, setDraftSubject] = useState(tpl.effective_subject || "");
  const [draftBody, setDraftBody] = useState(tpl.effective_body);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (isEditing) { setDraftSubject(tpl.effective_subject || ""); setDraftBody(tpl.effective_body); }
  }, [isEditing, tpl]);

  const Icon = tpl.channel === "email" ? Mail : tpl.channel === "sms" ? MessageSquare : Bell;
  return (
    <div className="border-b border-slate-100 py-3 last:border-b-0" data-message-template={idOf(tpl)}>
      <div className="grid items-center gap-2.5" style={{ gridTemplateColumns: "1fr auto" }}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-slate-900">
            <Icon className="h-3.5 w-3.5 text-slate-500" />
            {templateName(tpl.key)}
            <span className="rounded-full bg-slate-100 px-1.5 py-px text-[9px] uppercase tracking-wide text-slate-600">{channelWords(tpl.channel)}</span>
            {tpl.tenant_customized && <span className={`rounded-full px-1.5 py-px text-[9px] uppercase tracking-wide ${TONE.warn.pill}`}>Your wording</span>}
          </div>
          {!isEditing && tpl.effective_subject && (
            <div className="mt-1 text-[11px] text-slate-500"><strong>Subject:</strong> {tpl.effective_subject}</div>
          )}
        </div>
        <div className="flex gap-1.5">
          {!isEditing && <Button variant="ghost" size="sm" onClick={onEdit}>{tpl.tenant_customized ? "Edit" : "Change the wording"}</Button>}
          {tpl.tenant_customized && !isEditing && !confirming && <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>Put back the standard message</Button>}
        </div>
      </div>

      {confirming && !isEditing && (
        <div className={`mt-2 flex flex-wrap items-center gap-2 rounded border p-2 text-xs ${TONE.warn.box} ${TONE.warn.border}`} data-message-revert-confirm>
          <span className="flex-1">Put back the standard message? Your wording is removed.</span>
          <Button variant="primary" size="sm" onClick={() => { setConfirming(false); onRevert(); }}>Yes, put it back</Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      )}

      {isEditing ? (
        <div className="mt-2.5">
          {tpl.channel === "email" && (
            <label className="mb-2 block">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Subject</span>
              <input value={draftSubject} onChange={(e) => setDraftSubject(e.target.value)}
                className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs" />
            </label>
          )}
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Message</span>
            <textarea value={draftBody} onChange={(e) => setDraftBody(e.target.value)} rows={6}
              className="mt-1 w-full resize-y rounded border border-slate-200 px-2.5 py-2 text-xs" />
          </label>
          <div className="mt-1.5 text-[10px] text-slate-500">
            Fill-ins you can use: {MERGE_FIELDS.map((f) => <code key={f} className="mr-1">{`{{${f}}}`}</code>)}
          </div>
          <div className="mt-2.5 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
            <Button variant="primary" size="sm" disabled={!draftBody.trim()} onClick={() => onSave(tpl.channel === "email" ? draftSubject : null, draftBody)}>Save changes</Button>
          </div>
        </div>
      ) : (
        <div className="mt-1.5 whitespace-pre-wrap rounded border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-600">
          {tpl.effective_body}
        </div>
      )}
    </div>
  );
}

export default OliverMessageTemplatesTab;
