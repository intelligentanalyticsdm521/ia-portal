// ChoosePagesModal: Social Channels' "Choose pages" window (16 Nov 2026).
//
// Opens after Connect when the person manages two or more pages on the network
// (the sign-in window hands over a pick id), and from "Change pages" on a
// connected card. Lists the pages (never a token), ticks what is connected,
// and Save sends the ticked ones to platform-api:
//   GET  /api/v1/social-oauth/picks/:pickId
//   POST /api/v1/social-oauth/picks/:pickId   { page_ids }
// The rules (ticks, one page per network, words) are lib/socialPagePicker.ts.
// Shown only while platform-api's switch SOCIAL_PAGE_PICKER_ENABLED is on.

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { IadmModal, IadmButton } from "../IadmModal";
import {
  type PickView,
  initialSelection,
  toggleSelection,
  canSave,
  pickerSubtitle,
  onePageNote,
  pageDetail,
  networkName,
  pageWord,
} from "../../lib/socialPagePicker";

interface Props {
  pickId: string;
  /** e.g. https://<platform-api>/api/v1 */
  platformBase: string;
  /** Headers for platform-api (Bearer + x-tenant-key). */
  headers: () => Promise<Record<string, string>>;
  onClose: () => void;
  /** After a save: reload the connections. */
  onSaved: () => void;
}

export function ChoosePagesModal({ pickId, platformBase, headers, onClose, onSaved }: Props) {
  const [view, setView] = useState<PickView | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${platformBase}/social-oauth/picks/${encodeURIComponent(pickId)}`, { headers: await headers() });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.message || `Could not load your pages (${res.status}).`);
        if (!cancelled) {
          const v = body.data as PickView;
          setView(v);
          setSelected(initialSelection(v));
        }
      } catch (err) {
        if (!cancelled) setError((err as Error)?.message || "Could not load your pages.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [pickId, platformBase, headers]);

  async function save() {
    if (!view || !canSave(selected, view) || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${platformBase}/social-oauth/picks/${encodeURIComponent(pickId)}`, {
        method: "POST",
        headers: { ...(await headers()), "Content-Type": "application/json" },
        body: JSON.stringify({ page_ids: selected }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || `Could not save your pages (${res.status}).`);
      onSaved();
      onClose();
    } catch (err) {
      setError((err as Error)?.message || "Could not save your pages.");
    } finally {
      setSaving(false);
    }
  }

  const net = view ? networkName(view.platform) : "";
  const note = view ? onePageNote(view) : null;

  return (
    <IadmModal
      open
      onClose={onClose}
      product="arion"
      size="nav"
      title={view ? `Choose ${net} ${pageWord(view.platform, 2)}` : "Choose pages"}
      subtitle={view ? pickerSubtitle(view) : undefined}
      footer={
        <>
          <IadmButton variant="primary" onClick={save} disabled={!view || !canSave(selected, view) || saving}
            title="Connect the ticked pages to this business. Unticked pages that were connected are removed.">
            {saving ? "Saving…" : "Save"}
          </IadmButton>
          <IadmButton variant="ghost" onClick={onClose} title="Close without changing anything.">Cancel</IadmButton>
        </>
      }
    >
      <div className="flex flex-col gap-3 p-1 text-sm" data-tour="social-choose-pages">
        {loading && (
          <div className="flex items-center gap-2 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading your pages…</div>
        )}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-900">{error}</div>}
        {view && (
          <>
            <ul className="flex flex-col gap-2">
              {view.pages.map((p) => {
                const on = selected.includes(p.id);
                const detail = pageDetail(p);
                return (
                  <li key={p.id}>
                    <label className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 ${on ? "border-[#2563eb] bg-blue-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                      <input
                        type={view.several_allowed ? "checkbox" : "radio"}
                        name="social-page"
                        className="mt-0.5"
                        checked={on}
                        onChange={() => setSelected((s) => toggleSelection(s, p.id, view.several_allowed))}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{p.name || p.id}</span>
                        {detail && <span className="block text-xs text-slate-500">{detail}</span>}
                      </span>
                      {p.connected && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">Connected now</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
            {view.other_connected.length > 0 && (
              <p className="text-xs text-slate-600">
                Also connected through another sign-in, and kept: {view.other_connected.map((o) => o.name || o.id).join(", ")}.
              </p>
            )}
            {note && <p className="text-xs text-slate-600">{note}</p>}
            <p className="text-xs text-slate-500">
              Unticking a page that is connected now removes it from this business. Posts go out as the page, not as you.
            </p>
          </>
        )}
      </div>
    </IadmModal>
  );
}

export default ChoosePagesModal;
