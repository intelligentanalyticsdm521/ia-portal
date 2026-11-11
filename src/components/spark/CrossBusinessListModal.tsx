/**
 * CrossBusinessListModal — SPARK > Lists > "New list from another business" (business groups, phase 2;
 * mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html APPROVED 11 Nov 2026, tab 3):
 *
 *   New list from the other business
 *   "Briarwood Dental patients tagged Sleep consult who are not Briarwood Sleep contacts yet": 86 people.
 *   [amber] Copying contacts between two businesses is a deliberate step. For healthcare practices,
 *           using patient lists across separate companies may need patient permission; check with your
 *           compliance contact. Each copy is logged with who did it and when, and consent never copies:
 *           these people start as "not asked" in Briarwood Sleep.
 *   [Copy 86 contacts to Briarwood Sleep] [Cancel]
 *
 * The rule's two parts (which business, which tag) are picked here; the number is the server's
 * (oliver-api POST /business-group/spark/list/preview), read only from a business the person owns
 * or runs. Copy sends the number the person saw: if the list changed meanwhile, nothing is copied
 * and the new number shows. The copy makes a list in this business and is logged on both
 * businesses; the log of copies in and out is at the bottom.
 */
import { useCallback, useEffect, useState } from 'react';
import { IadmModal, IadmButton } from '../IadmModal';
import { useOliverApi } from '../../hooks/useOliverApi';
import {
  copyButtonWords, copyLogWords, errorWords,
  type CopyResult, type ListPreview, type SparkSourcesAnswer,
} from '../../lib/businessGroup';

export function CrossBusinessListModal({ open, onClose, presetFrom = null, presetTag = null, onCopied }: {
  open: boolean;
  onClose: () => void;
  presetFrom?: string | null;
  presetTag?: number | null;
  /** After a copy: the list it made (so the page can reload and open it). */
  onCopied?: (listId: number | null) => void;
}) {
  const { get, post } = useOliverApi();
  const [sources, setSources] = useState<SparkSourcesAnswer | null>(null);
  const [fromId, setFromId] = useState<string>('');
  const [tagId, setTagId] = useState<string>('');
  const [preview, setPreview] = useState<ListPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<CopyResult | null>(null);

  const loadSources = useCallback(async () => {
    try {
      const s = await get<SparkSourcesAnswer>('/business-group/spark/sources');
      setSources(s);
      const pick = s.sources.find((x) => x.tenant_id.toUpperCase() === String(presetFrom || '').toUpperCase()) || s.sources[0] || null;
      setFromId(pick?.tenant_id || '');
      const tag = pick?.tags.find((t) => t.id === presetTag) || null;
      setTagId(tag ? String(tag.id) : '');
    } catch (e) {
      setError(errorWords(e, "Your other businesses couldn't be loaded just now. Please try again in a minute."));
    }
  }, [get, presetFrom, presetTag]);

  useEffect(() => {
    if (!open) return;
    setSources(null); setPreview(null); setError(null); setDone(null);
    void loadSources();
  }, [open, loadSources]);

  useEffect(() => {
    if (!open || !fromId) return;
    let live = true;
    setPreview(null);
    post<ListPreview>('/business-group/spark/list/preview', { from_tenant_id: fromId, tag_id: tagId ? Number(tagId) : null })
      .then((p) => { if (live) setPreview(p); })
      .catch((e) => { if (live) setError(errorWords(e)); });
    return () => { live = false; };
  }, [open, fromId, tagId, post]);

  async function copy() {
    if (!preview || preview.count < 1) return;
    setBusy(true); setError(null);
    try {
      const r = await post<CopyResult>('/business-group/spark/copy', {
        from_tenant_id: preview.from.tenant_id, tag_id: preview.tag?.id ?? null, expected_count: preview.count, confirmed: true,
      });
      setDone(r);
      onCopied?.(r.list_id);
      await loadSources();
    } catch (e) {
      setError(errorWords(e));
      // The number may have changed: read it again so the button shows the new one.
      try {
        setPreview(await post<ListPreview>('/business-group/spark/list/preview', { from_tenant_id: preview.from.tenant_id, tag_id: preview.tag?.id ?? null }));
      } catch { /* keep the error */ }
    } finally { setBusy(false); }
  }

  const from = sources?.sources.find((s) => s.tenant_id === fromId) || null;
  const hereName = sources?.here.name || 'this business';

  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="spark"
      eyebrow="SPARK > LISTS"
      title="New list from the other business"
      subtitle={`People of a business in your group who are not ${hereName} contacts yet`}
      size="info"
      footer={done ? (
        <IadmButton variant="accent" product="spark" onClick={onClose}>Done</IadmButton>
      ) : (
        <>
          <IadmButton variant="ghost" onClick={onClose}>Cancel</IadmButton>
          <IadmButton
            variant="accent"
            product="spark"
            onClick={copy}
            disabled={busy || !preview || preview.count < 1 || preview.count > preview.max}
            data-tour="cross-business-copy"
            title={`Makes a new list in ${hereName}. Consent is not copied: everyone starts with marketing emails off.`}
          >
            {busy ? 'Copying...' : preview ? (preview.count > 0 ? copyButtonWords(preview.count, preview.to.name) : 'Nothing to copy') : 'Copy contacts'}
          </IadmButton>
        </>
      )}
    >
      <div className="space-y-3 p-5" data-tour="cross-business-list">
        {!sources && !error && <div className="text-sm text-slate-500">Loading your other businesses...</div>}

        {sources && !done && (
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
            <label className="spark-field">
              <span className="spark-field-label">Business</span>
              <select className="spark-field-input" value={fromId} onChange={(e) => { setFromId(e.target.value); setTagId(''); }} data-tour="cross-business-from">
                {sources.sources.map((s) => <option key={s.tenant_id} value={s.tenant_id}>{s.name}</option>)}
              </select>
            </label>
            <label className="spark-field">
              <span className="spark-field-label">Tagged</span>
              <select className="spark-field-input" value={tagId} onChange={(e) => setTagId(e.target.value)} data-tour="cross-business-tag">
                <option value="">Any tag (every contact)</option>
                {(from?.tags || []).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.contact_count.toLocaleString('en-US')})</option>)}
              </select>
            </label>
          </div>
        )}

        {sources && !done && (
          <p className="text-sm text-slate-700" data-tour="cross-business-rule">
            {preview
              ? <>&ldquo;{preview.rule_words}&rdquo;: <strong>{preview.count.toLocaleString('en-US')} {preview.count === 1 ? 'person' : 'people'}</strong>.</>
              : 'Counting...'}
            {preview?.skipped_words ? <span className="block text-xs text-slate-500" data-copy-skipped>{preview.skipped_words}</span> : null}
          </p>
        )}

        {sources && !done && (
          <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900" role="note" data-tour="cross-business-note">
            {preview?.note || sources.note}
          </div>
        )}

        {preview && preview.count > preview.max && (
          <p className="text-sm text-amber-900">One copy can move up to {preview.max.toLocaleString('en-US')} people. Pick a tag to make the list smaller.</p>
        )}

        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">{error}</div>}

        {done && (
          <div className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900" role="status" data-copy-done>
            Copied {done.copied.toLocaleString('en-US')} {done.copied === 1 ? 'contact' : 'contacts'} from {done.from.name} to {done.to.name}.
            {' '}They are in a new list here, &ldquo;From {done.from.name}{done.tag ? `: ${done.tag.name}` : ''}&rdquo;, and everyone starts with marketing emails off until they say yes here.
            {done.skipped_words ? ` ${done.skipped_words}` : ''}{' '}
            The copy is logged in both businesses.
          </div>
        )}

        {sources && sources.copies.length > 0 && (
          <div data-tour="cross-business-log">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Copies between your businesses</h3>
            <ul className="mt-1 space-y-1 text-xs text-slate-600">
              {sources.copies.map((c) => <li key={c.copy_id}>{copyLogWords(c)}. {c.rule_words}.</li>)}
            </ul>
          </div>
        )}
      </div>
    </IadmModal>
  );
}

export default CrossBusinessListModal;
