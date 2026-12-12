// SparkCampaignWindow — a campaign opened from SPARK -> Campaigns -> Email
// (27 Oct 2026, SCOPE_CAMPAIGNS_AND_SENDS_2026-10-27, register
// D-CAMPAIGN-SENDS-DESIGN).
//
// Brandon, 27 Oct 2026: "would we just keep the most recent campaign on top and
// then you open it and you can see total stats, plus each send? ... Then we can
// track revisions."
//
// Four sections:
//   Totals        every send added up: sent, delivered, bounced, opened,
//                 clicked, replied, unsubscribed; an A/B test as "A 39 sent ·
//                 8% opened | B 11 sent · 9% opened" and the verdict in words.
//   Sends         newest first: the day, where it came from (one-off / the
//                 journey's name), people, opened, clicked, bounced. Open one
//                 for its people, each sent / opened / clicked / bounced.
//   What went out the copy kept with each send (later edits never rewrite it).
//   Revisions     every save: what changed, who, when.
// The header carries the status (Draft / Ready / Archived) and its moves, and
// Edit (the composer).
//
// LUMEN: GET /campaigns/:id (totals), /sends, /sends/:id (copies),
// /sends/:id/recipients, /revisions, PATCH /status.
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { IadmModal, IadmButton } from "../IadmModal";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import type { CampaignJourney } from "../../lib/campaignListRow";
import {
  LIFECYCLE_WORDS, lifecycleOf, lifecycleBadgeClass, lifecycleActions, usedByText, rateText, sendDayText,
  sendSourceText, sendTitle, versionsLine, copyNote, revisionLine, totalsTiles, deliveryNote, OPENS_NOT_TRACKED_NOTE,
  type Lifecycle, type SendRow, type RevisionRow, type CampaignTotals,
} from "../../lib/campaignWindow";

interface Detail {
  id: number;
  name: string;
  type: string;
  status: string;
  lifecycle_status?: string | null;
  subject?: string | null;
  content_html?: string | null;
  content_text?: string | null;
  journeys?: CampaignJourney[];
  totals?: (CampaignTotals & {
    versions: Array<{ variant: "A" | "B" | null; campaign_id: number; sent: number; opened: number; clicked: number; tracked: number; open_rate: number | null; click_rate: number | null }>;
    ab: { id: number; name: string; status: string; winner_variant: string | null; verdict: { text: string } | null } | null;
  }) | null;
}

interface Copy {
  id: number;
  campaign_id: number;
  variant: "A" | "B" | null;
  subject: string | null;
  from_name: string | null;
  from_email: string | null;
  content_html: string | null;
  content_text: string | null;
  copy_source: string;
  captured_at: string;
  people: number;
}

interface Person {
  recipient_id: number;
  variant: "A" | "B" | null;
  name: string | null;
  email: string | null;
  company: string | null;
  sent_at: string | null;
  sent: boolean;
  opened: boolean;
  clicked: boolean;
  bounced: boolean;
  unsubscribed: boolean;
  tracked: boolean;
}

type Section = "Totals" | "Sends" | "What went out" | "Revisions";
const SECTIONS: Section[] = ["Totals", "Sends", "What went out", "Revisions"];

const when = (at: string | null | undefined) => (at ? new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—");
const yes = (b: boolean) => (b ? "Yes" : "—");

/** "4 (8%)", "Not tracked" or "—" for a send's opened / clicked cell. */
function countCell(count: number, sent: number, tracked: number): string {
  const r = rateText(count, sent, tracked);
  if (r === "Not tracked" || r === "—") return r;
  return `${count.toLocaleString()} (${r})`;
}

export function SparkCampaignWindow({ campaignId, open, onClose, onEdit, onChanged }: {
  campaignId: number | null;
  open: boolean;
  onClose: () => void;
  /** Open the composer on this campaign. */
  onEdit: (id: number) => void;
  /** The status moved: the list reloads. */
  onChanged?: () => void;
}) {
  const { get, patch, ready } = useSparkApi() as unknown as {
    get: <T>(p: string) => Promise<T>;
    patch: <T>(p: string, body: unknown) => Promise<T>;
    ready: boolean;
  };
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("Totals");
  const [sends, setSends] = useState<SendRow[] | null>(null);
  const [revisions, setRevisions] = useState<RevisionRow[] | null>(null);
  const [openSend, setOpenSend] = useState<SendRow | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [copies, setCopies] = useState<Copy[] | null>(null);
  const [copySendId, setCopySendId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const base = campaignId ? `/api/v1/campaigns/${campaignId}` : null;

  const loadDetail = useCallback(async () => {
    if (!ready || !base) return;
    try {
      const r = await get<{ data: Detail }>(base);
      setDetail(r?.data || null);
      setError(null);
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  }, [get, ready, base]);

  useEffect(() => {
    if (!open) return;
    setDetail(null); setSends(null); setRevisions(null); setOpenSend(null); setPeople(null); setCopies(null); setCopySendId(null);
    setSection("Totals"); setStatusNote(null);
    loadDetail();
  }, [open, campaignId, loadDetail]);

  // Sends feed Totals' "last sent" line, Sends and What went out: read once.
  useEffect(() => {
    if (!open || !ready || !campaignId || sends) return;
    get<{ data: SendRow[] }>(`/api/v1/campaigns/${campaignId}/sends`).then((r) => setSends(r?.data || [])).catch((e) => { setSends([]); setError(apiErrorMessage(e)); });
  }, [open, ready, campaignId, sends, get]);

  useEffect(() => {
    if (!open || !ready || !campaignId || section !== "Revisions" || revisions) return;
    get<{ data: RevisionRow[] }>(`/api/v1/campaigns/${campaignId}/revisions`).then((r) => setRevisions(r?.data || [])).catch((e) => { setRevisions([]); setError(apiErrorMessage(e)); });
  }, [open, ready, campaignId, section, revisions, get]);

  // What went out: the newest send's copies unless another send is picked.
  useEffect(() => {
    if (!open || !ready || !campaignId || section !== "What went out" || !sends) return;
    const pick = copySendId ?? sends.find((s) => s.source !== "earlier")?.id ?? null;
    if (pick == null) { setCopies([]); return; }
    if (copySendId == null) { setCopySendId(pick); return; }
    setCopies(null);
    get<{ data: { copies: Copy[] } }>(`/api/v1/campaigns/${campaignId}/sends/${pick}`).then((r) => setCopies(r?.data?.copies || [])).catch((e) => { setCopies([]); setError(apiErrorMessage(e)); });
  }, [open, ready, campaignId, section, sends, copySendId, get]);

  const showSend = async (s: SendRow) => {
    if (!campaignId) return;
    setOpenSend(s);
    setPeople(null);
    try {
      const r = await get<{ data: Person[] }>(`/api/v1/campaigns/${campaignId}/sends/${s.id}/recipients`);
      setPeople(r?.data || []);
    } catch (e) {
      setPeople([]);
      setError(apiErrorMessage(e));
    }
  };

  const life: Lifecycle = detail ? lifecycleOf({ ...detail, sent_count: detail.totals?.sent ?? 0 }) : "draft";
  const hasSends = Number(detail?.totals?.sent || 0) > 0;

  const move = async (to: Lifecycle) => {
    if (!campaignId) return;
    setBusy(true);
    setStatusNote(null);
    try {
      await patch(`/api/v1/campaigns/${campaignId}/status`, { status: to });
      setStatusNote(`Now ${LIFECYCLE_WORDS[to]}.`);
      setRevisions(null);
      await loadDetail();
      onChanged?.();
    } catch (e) {
      setStatusNote(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!open || !campaignId) return null;
  const t = detail?.totals || null;
  const name = detail?.name?.replace(/\s*\(A\)\s*$/, "") || "Campaign";
  const journeys = detail?.journeys || [];

  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="spark"
      eyebrow="SPARK · CAMPAIGN"
      title={<span data-tour="campaign-window-title">{name}</span>}
      subtitle={detail ? `${journeys.length ? `Used by ${usedByText(journeys)} · ` : ""}${t?.last_sent_at ? `Last sent ${when(t.last_sent_at)}` : "Not sent yet"}` : undefined}
      headerActions={detail ? (
        <div className="flex items-center gap-2">
          <span data-tour="campaign-window-status" className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${lifecycleBadgeClass(life)}`}>{LIFECYCLE_WORDS[life]}</span>
        </div>
      ) : undefined}
      size="info"
      footer={detail ? (
        <>
          {lifecycleActions(life, hasSends).map((a) => (
            <IadmButton
              key={a.to}
              variant={a.tone === "primary" ? "primary" : "ghost"}
              onClick={() => move(a.to)}
              disabled={busy}
              data-tour={`campaign-window-${a.to}`}
              title={a.to === "ready" ? "Ready: a send, a schedule or a journey can use it" : a.to === "archived" ? "Put it away: it stops showing as a choice for journeys" : "Back to Draft while you finish writing it"}
            >
              {a.label}
            </IadmButton>
          ))}
          {life !== "archived" && (
            <IadmButton variant="accent" product="spark" onClick={() => onEdit(campaignId)} data-tour="campaign-window-edit" title="Open the campaign to change or send it">
              Edit
            </IadmButton>
          )}
        </>
      ) : undefined}
    >
      {/* The window's body has no padding of its own (IadmModal leaves it to the
          window): the tiles and tabs sat against the window's edge, on a phone
          flush with the screen (D-CAMPAIGN-WINDOW-NO-PADDING, 28 Nov 2026). */}
      <div className="p-4 sm:p-5" data-campaign-window-body>
      {error && <p className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {statusNote && <p className="mb-3 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-tour="campaign-window-status-note">{statusNote}</p>}
      {!detail ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1" role="tablist">
            {SECTIONS.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={section === s}
                data-tour={`campaign-window-tab-${s.toLowerCase().replace(/\s+/g, "-")}`}
                onClick={() => { setSection(s); setOpenSend(null); }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${section === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                {s}
              </button>
            ))}
          </div>

          {section === "Totals" && t && (
            <section data-tour="campaign-window-totals" className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {totalsTiles(t).map((tile) => (
                  <div key={tile.label} className="rounded-lg border border-slate-200 bg-white px-3 py-2" title={tile.hint}>
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{tile.label}</div>
                    <div className="text-lg font-semibold text-slate-900">{tile.value}</div>
                    {tile.caption && <div className="text-[10px] leading-tight text-amber-800" data-zero-caption>{tile.caption}</div>}
                  </div>
                ))}
              </div>
              {deliveryNote(t) && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950" role="note" data-delivery-note>{deliveryNote(t)}</p>
              )}
              {t.ab && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm" data-tour="campaign-window-ab">
                  <div className="font-medium text-slate-900">A/B test: {versionsLine(t.versions) || "nothing sent yet"}</div>
                  {t.ab.verdict?.text && <div className="mt-0.5 text-slate-600">{t.ab.verdict.text}</div>}
                </div>
              )}
              {t.sent > 0 && t.tracked === 0 && (
                <p className="text-xs text-amber-700">{OPENS_NOT_TRACKED_NOTE}</p>
              )}
              <p className="text-xs text-slate-500">
                {sends == null ? "Reading the sends…" : sends.length ? `${sends.length} ${sends.length === 1 ? "send" : "sends"}. See each one in Sends.` : "Not sent yet."}
              </p>
            </section>
          )}

          {section === "Sends" && !openSend && (
            <section data-tour="campaign-window-sends">
              {sends == null ? <p className="text-sm text-slate-500">Loading…</p> : sends.length === 0 ? <p className="text-sm text-slate-500">Not sent yet.</p> : (
                <div className="overflow-auto rounded border border-slate-200">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">From</th>
                        <th className="px-3 py-2">People</th>
                        <th className="px-3 py-2">Opened</th>
                        <th className="px-3 py-2">Clicked</th>
                        <th className="px-3 py-2">Bounced</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sends.map((s) => (
                        <tr key={s.id} className="cursor-pointer hover:bg-slate-50" onClick={() => showSend(s)} data-tour={`campaign-send-${s.id}`} title={sendTitle(name, s)}>
                          <td className="px-3 py-2 text-slate-900">{s.source === "earlier" ? "Earlier" : sendDayText(s.send_day, s.started_at)}</td>
                          <td className="px-3 py-2 text-slate-600">
                            {sendSourceText(s)}
                            {s.versions.some((v) => v.variant) && <div className="text-xs text-slate-500">{versionsLine(s.versions)}</div>}
                          </td>
                          <td className="px-3 py-2">{s.people.toLocaleString()}</td>
                          <td className="px-3 py-2">{countCell(s.opened, s.sent, s.tracked)}</td>
                          <td className="px-3 py-2">{countCell(s.clicked, s.sent, s.tracked)}</td>
                          <td className="px-3 py-2">{s.bounced.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {section === "Sends" && openSend && (
            <section data-tour="campaign-window-send-people" className="space-y-2">
              <button type="button" onClick={() => setOpenSend(null)} className="inline-flex items-center gap-1 text-xs font-semibold hover:underline" style={{ color: PRODUCT_COLORS.spark }} data-tour="campaign-window-all-sends">
                <ArrowLeft className="h-3 w-3" /> All sends
              </button>
              <h3 className="text-sm font-semibold text-slate-900">{sendTitle(name, openSend)}</h3>
              <p className="text-xs text-slate-600">
                Sent {openSend.sent.toLocaleString()} · Opened {countCell(openSend.opened, openSend.sent, openSend.tracked)} · Clicked {countCell(openSend.clicked, openSend.sent, openSend.tracked)} · Bounced {openSend.bounced.toLocaleString()}
                {openSend.versions.some((v) => v.variant) ? ` · ${versionsLine(openSend.versions)}` : ""}
              </p>
              {people == null ? <p className="text-sm text-slate-500">Loading…</p> : (
                <div className="max-h-[420px] overflow-auto rounded border border-slate-200 bg-white">
                  <table className="min-w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-2 py-1.5">Person</th>
                        {openSend.versions.some((v) => v.variant) && <th className="px-2 py-1.5">Version</th>}
                        <th className="px-2 py-1.5">Sent</th>
                        <th className="px-2 py-1.5">Opened</th>
                        <th className="px-2 py-1.5">Clicked</th>
                        <th className="px-2 py-1.5">Bounced</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {people.map((p) => (
                        <tr key={p.recipient_id}>
                          <td className="px-2 py-1.5">
                            <div className="text-slate-900">{p.name || p.email || "Unknown"}</div>
                            {p.name && p.email && <div className="text-slate-500">{p.email}</div>}
                            {p.unsubscribed && <div className="text-amber-700">Unsubscribed</div>}
                          </td>
                          {openSend.versions.some((v) => v.variant) && <td className="px-2 py-1.5">{p.variant || "—"}</td>}
                          <td className="px-2 py-1.5">{p.sent && p.sent_at ? when(p.sent_at) : yes(p.sent)}</td>
                          <td className="px-2 py-1.5">{p.tracked ? yes(p.opened) : "Not tracked"}</td>
                          <td className="px-2 py-1.5">{p.tracked ? yes(p.clicked) : "Not tracked"}</td>
                          <td className="px-2 py-1.5">{yes(p.bounced)}</td>
                        </tr>
                      ))}
                      {people.length === 0 && <tr><td colSpan={6} className="px-2 py-3 text-center text-slate-400">Nobody in this send.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {section === "What went out" && (
            <section data-tour="campaign-window-what-went-out" className="space-y-3">
              {sends && sends.filter((s) => s.source !== "earlier").length > 1 && (
                <label className="block text-xs text-slate-600">Send
                  <select className="spark-field-select ml-2" value={copySendId ?? ""} onChange={(e) => setCopySendId(Number(e.target.value))}>
                    {sends.filter((s) => s.source !== "earlier").map((s) => <option key={s.id} value={s.id}>{sendTitle(name, s)}</option>)}
                  </select>
                </label>
              )}
              {copies == null ? <p className="text-sm text-slate-500">Loading…</p> : copies.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {sends && sends.length ? "No copy was kept for these sends (they went out before copies were kept). The campaign as it is now is under Edit." : "Not sent yet."}
                </p>
              ) : (
                <div className={`grid gap-3 ${copies.length > 1 ? "md:grid-cols-2" : ""}`}>
                  {copies.map((c) => (
                    <div key={c.id} className="rounded border border-slate-200 bg-white" data-tour={`campaign-window-copy-${c.variant || "only"}`}>
                      <div className="border-b border-slate-100 px-3 py-2">
                        {c.variant && <div className="text-[10px] font-semibold uppercase text-slate-500">Version {c.variant} · {c.people.toLocaleString()} people</div>}
                        <div className="font-medium text-slate-900">{c.subject || "No subject"}</div>
                        {(c.from_name || c.from_email) && <div className="text-xs text-slate-500">From {[c.from_name, c.from_email && `<${c.from_email}>`].filter(Boolean).join(" ")}</div>}
                        {copyNote(c.copy_source) && <div className="mt-1 text-xs text-amber-700">{copyNote(c.copy_source)}</div>}
                      </div>
                      {c.content_html ? (
                        <iframe title={`${c.variant ? `Version ${c.variant}` : "The email"} as sent`} srcDoc={c.content_html || ""} sandbox="" className="h-[320px] w-full bg-white" />
                      ) : (
                        <pre className="whitespace-pre-wrap px-3 py-2 text-xs text-slate-700">{c.content_text || ""}</pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === "Revisions" && (
            <section data-tour="campaign-window-revisions">
              {revisions == null ? <p className="text-sm text-slate-500">Loading…</p> : revisions.length === 0 ? <p className="text-sm text-slate-500">No saved changes yet.</p> : (
                <ul className="divide-y divide-slate-100 rounded border border-slate-200 bg-white">
                  {revisions.map((r) => {
                    const line = revisionLine(r);
                    return (
                      <li key={r.id} className="px-3 py-2 text-sm">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-medium text-slate-900">{line.what}</span>
                          <span className="text-xs text-slate-500">{when(r.changed_at)}</span>
                        </div>
                        {line.who && <div className="text-xs text-slate-500">{line.who}</div>}
                        {r.subject && <div className="mt-0.5 text-xs text-slate-600">Subject: {r.subject}</div>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
      </div>
    </IadmModal>
  );
}

/**
 * Draft / Ready / Archived inside the composer (a Draft opens there): the
 * status and its moves, so a finished draft can be made Ready for a journey.
 */
export function SparkCampaignStatusStrip({ campaignId, onChanged }: { campaignId: number; onChanged?: () => void }) {
  const { get, patch, ready } = useSparkApi() as unknown as {
    get: <T>(p: string) => Promise<T>;
    patch: <T>(p: string, body: unknown) => Promise<T>;
    ready: boolean;
  };
  const [detail, setDetail] = useState<Detail | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    if (!ready || !campaignId) return;
    get<{ data: Detail }>(`/api/v1/campaigns/${campaignId}`).then((r) => setDetail(r?.data || null)).catch(() => {});
  }, [get, ready, campaignId]);
  useEffect(() => { load(); }, [load]);
  if (!detail || detail.type !== "email") return null;
  const hasSends = Number(detail.totals?.sent || 0) > 0;
  const life = lifecycleOf({ ...detail, sent_count: detail.totals?.sent ?? 0 });
  const move = async (to: Lifecycle) => {
    setBusy(true);
    setNote(null);
    try {
      await patch(`/api/v1/campaigns/${campaignId}/status`, { status: to });
      setNote(to === "ready" ? "Ready: a journey can pick it now." : `Now ${LIFECYCLE_WORDS[to]}.`);
      load();
      onChanged?.();
    } catch (e) {
      setNote(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" data-tour="campaign-status-strip">
      <span className="text-xs text-slate-500">Status</span>
      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${lifecycleBadgeClass(life)}`}>{LIFECYCLE_WORDS[life]}</span>
      {lifecycleActions(life, hasSends).map((a) => (
        <button
          key={a.to}
          type="button"
          disabled={busy}
          onClick={() => move(a.to)}
          data-tour={`campaign-status-${a.to}`}
          className={`rounded px-2 py-1 text-xs font-semibold ${a.tone === "primary" ? "text-white" : "border border-slate-300 text-slate-700 hover:bg-slate-50"}`}
          style={a.tone === "primary" ? { background: PRODUCT_COLORS.spark } : undefined}
          title={a.to === "ready" ? "Save first: Ready marks the campaign as saved now, so a send, a schedule or a journey can use it" : undefined}
        >
          {a.label}
        </button>
      ))}
      {note && <span className="text-xs text-slate-600" data-tour="campaign-status-note">{note}</span>}
    </div>
  );
}
