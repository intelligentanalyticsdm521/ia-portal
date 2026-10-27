// SparkCampaignSentPanel — "What was sent", inside the campaign's own view
// (SparkCampaignComposerModal), 27 Oct 2026, D-CAMPAIGN-JOURNEY-VISIBILITY.
//
// Brandon, on "New Leads - Email 1" after the Leads Marketing journey sent it
// to 50 people while the list still read draft: "What is the point of the email
// campaign if I can't see what was sent". This panel says which journeys send
// the campaign, the counts, each half of its A/B test as it went out (subject
// and body), and the people it went to with sent / opened / clicked / bounced.
// It shows only once something has been sent or a journey uses the campaign.
import { useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { PRODUCT_COLORS } from "../../config/productTheme";
import type { CampaignJourney } from "../../lib/campaignListRow";

interface Variant {
  variant: "A" | "B";
  campaign_id: number;
  name: string | null;
  subject: string | null;
  content_html: string | null;
  content_text: string | null;
  sent_count: number;
  opened_count: number;
  clicked_count: number;
  bounced_count: number;
  tracked_count: number;
  last_sent_at: string | null;
}

interface Detail {
  id: number;
  subject?: string | null;
  content_html?: string | null;
  content_text?: string | null;
  stats?: { sent_count?: number; opened_count?: number; clicked_count?: number; bounced_count?: number };
  journeys?: CampaignJourney[];
  ab_test?: { id: number; name: string; status: string; variants: Variant[] } | null;
}

export interface SentRecipient {
  recipient_id: number;
  campaign_id: number;
  variant: "A" | "B" | null;
  name: string | null;
  email: string | null;
  sent_at: string | null;
  sent: boolean;
  opened: boolean;
  clicked: boolean;
  bounced: boolean;
  tracked: boolean;
}

/** The halves to show: the A/B test's two, else the campaign itself. PURE. */
export function sentVersions(d: Detail): Variant[] {
  if (d.ab_test?.variants?.length) return d.ab_test.variants;
  const s = d.stats || {};
  return [{
    variant: "A", campaign_id: d.id, name: null, subject: d.subject ?? null, content_html: d.content_html ?? null,
    content_text: d.content_text ?? null, sent_count: Number(s.sent_count || 0), opened_count: Number(s.opened_count || 0),
    clicked_count: Number(s.clicked_count || 0), bounced_count: Number(s.bounced_count || 0), tracked_count: -1, last_sent_at: null,
  }];
}

const yes = (b: boolean) => (b ? "Yes" : "—");

export function SparkCampaignSentPanel({ campaignId }: { campaignId: number }) {
  const { get, ready } = useSparkApi();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [people, setPeople] = useState<SentRecipient[]>([]);
  const [showPeople, setShowPeople] = useState(false);

  useEffect(() => {
    if (!ready || !campaignId) return;
    let live = true;
    get<{ data: Detail }>(`/api/v1/campaigns/${campaignId}`).then((r) => { if (live) setDetail(r?.data || null); }).catch(() => {});
    get<{ data: SentRecipient[] }>(`/api/v1/campaigns/${campaignId}/recipients?pair=1`).then((r) => { if (live) setPeople(r?.data || []); }).catch(() => {});
    return () => { live = false; };
  }, [get, ready, campaignId]);

  if (!detail) return null;
  const versions = sentVersions(detail);
  const sent = versions.reduce((n, v) => n + v.sent_count, 0);
  const journeys = detail.journeys || [];
  if (!sent && !journeys.length) return null;
  const opened = versions.reduce((n, v) => n + v.opened_count, 0);
  const clicked = versions.reduce((n, v) => n + v.clicked_count, 0);
  const bounced = versions.reduce((n, v) => n + v.bounced_count, 0);
  const untracked = people.length > 0 && people.every((p) => !p.tracked);
  const last = people.reduce<string | null>((m, p) => (p.sent_at && (!m || p.sent_at > m) ? p.sent_at : m), null);

  return (
    <section data-tour="campaign-what-was-sent" className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">What was sent</h3>
        {last && <span className="text-xs text-slate-500">Last sent {new Date(last).toLocaleString()}</span>}
      </div>
      {journeys.length > 0 && (
        <p className="mt-1 text-slate-700" data-tour="campaign-journeys">
          In use by{" "}
          {journeys.map((j, i) => (
            <span key={j.flow_id}>
              {i > 0 && ", "}
              <a href="/app/services/spark_journey_builder" className="font-medium hover:underline" style={{ color: PRODUCT_COLORS.spark }}>{j.name}</a>
              {j.status && j.status !== "active" ? ` (${j.status})` : ""}
            </span>
          ))}
          . The journey sends it one person at a time, so it stays editable.
        </p>
      )}
      <p className="mt-1 text-slate-700" data-tour="campaign-sent-totals">
        Sent to <b>{sent.toLocaleString()}</b>
        {versions.length > 1 ? ` (${versions.map((v) => `${v.variant}: ${v.sent_count}`).join(", ")})` : ""}
        {" · "}Opened {untracked ? "not tracked" : opened}
        {" · "}Clicked {untracked ? "not tracked" : clicked}
        {" · "}Bounced {untracked ? "not tracked" : bounced}
      </p>
      {untracked && (
        <p className="mt-1 text-xs text-amber-700">These went out through a mailbox that returns no message id, so opens, clicks and bounces cannot be matched to them.</p>
      )}

      <div className={`mt-3 grid gap-3 ${versions.length > 1 ? "md:grid-cols-2" : ""}`}>
        {versions.map((v) => (
          <div key={v.campaign_id} className="rounded border border-slate-200 bg-white" data-tour={`campaign-sent-version-${v.variant}`}>
            <div className="border-b border-slate-100 px-3 py-2">
              {versions.length > 1 && <div className="text-[10px] font-semibold uppercase text-slate-500">Version {v.variant} · sent to {v.sent_count}</div>}
              <div className="font-medium text-slate-900">{v.subject || "No subject"}</div>
            </div>
            {v.content_html ? (
              <iframe title={`Version ${v.variant} as sent`} srcDoc={v.content_html} sandbox="" className="h-[260px] w-full bg-white" />
            ) : (
              <pre className="whitespace-pre-wrap px-3 py-2 text-xs text-slate-700">{v.content_text || ""}</pre>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        data-tour="campaign-sent-people"
        onClick={() => setShowPeople((x) => !x)}
        className="mt-3 text-xs font-semibold hover:underline"
        style={{ color: PRODUCT_COLORS.spark }}
      >
        {showPeople ? "Hide" : "Show"} the {people.length.toLocaleString()} people it went to
      </button>
      {showPeople && (
        <div className="mt-2 max-h-[320px] overflow-auto rounded border border-slate-200 bg-white">
          <table className="min-w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-2 py-1.5">Person</th>
                {versions.length > 1 && <th className="px-2 py-1.5">Version</th>}
                <th className="px-2 py-1.5">Sent</th>
                <th className="px-2 py-1.5">Opened</th>
                <th className="px-2 py-1.5">Clicked</th>
                <th className="px-2 py-1.5">Bounced</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {people.map((p) => (
                <tr key={p.recipient_id}>
                  <td className="px-2 py-1.5"><div className="text-slate-900">{p.name || p.email || "Unknown"}</div>{p.name && p.email && <div className="text-slate-500">{p.email}</div>}</td>
                  {versions.length > 1 && <td className="px-2 py-1.5">{p.variant || "—"}</td>}
                  <td className="px-2 py-1.5">{p.sent && p.sent_at ? new Date(p.sent_at).toLocaleString() : yes(p.sent)}</td>
                  <td className="px-2 py-1.5">{p.tracked ? yes(p.opened) : "not tracked"}</td>
                  <td className="px-2 py-1.5">{p.tracked ? yes(p.clicked) : "not tracked"}</td>
                  <td className="px-2 py-1.5">{p.tracked ? yes(p.bounced) : "not tracked"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
