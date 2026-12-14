import { useEffect, useState } from 'react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { Card, AddonUpsell, EmptyPanel, Loading, ConsultingUpsell, ErrorBanner } from '../../components/Ui';
import type { SeoReportModel, SeoReportRow, SeoReportsResponse, SeoReportHistoryRow, SeoReportCadence } from '../../../lib/arionApi';

// SEO > Reports (scope SCOPE_SEO_TOOLS_WITHOUT_SERANKING section 3 "Reports",
// 5.7; arion-api routes/arion/seoReports.js). Replaces the five static cards
// and their dead button:
//   - this website's report for the last 30 days, made from our own tables
//     (search visibility, the keywords that moved, our audit score, link
//     strength and AI visibility, each labelled ours), with "Keep this report";
//   - the schedule: every week, every 2 weeks or every month, who it goes to
//     (the default follows the SEO add-on: Essentials monthly, Growth every
//     2 weeks, Authority weekly; D-SEO-REPORT-CADENCE-NOT-BY-TIER);
//   - the past reports, each with a PDF the person downloads by pressing
//     Download (nothing downloads on its own).

/** What happened to a report's email, in plain words. */
export function emailWords(r: Pick<SeoReportHistoryRow, 'kind' | 'emailStatus' | 'emailedTo'>): string {
  const s = r.emailStatus || '';
  if (!s) return r.kind === 'by_hand' ? 'Kept by hand; not emailed.' : 'Not emailed yet.';
  if (s === 'sent') return r.emailedTo.length ? `Emailed to ${r.emailedTo.join(', ')}.` : 'Emailed.';
  if (s === 'not_attempted:disabled') return 'Not emailed: report emails are switched off.';
  if (s === 'not_attempted:not_in_allowlist') return 'Not emailed: report emails are not switched on for this business yet.';
  if (s === 'not_attempted:no_email_on_file') return 'Not emailed: there is no email address to send it to.';
  if (s === 'not_attempted:gate_unavailable') return 'Not emailed: we could not check the email preferences when it was made.';
  if (s === 'not_attempted:sender_not_configured') return 'Not emailed: email sending is not set up yet.';
  if (s.startsWith('suppressed:')) return 'Not emailed: the person it goes to asked not to get these emails.';
  if (s.startsWith('failed:')) return 'The email could not be sent.';
  return 'Not emailed.';
}

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');

function ReportView({ model, rows }: { model: SeoReportModel; rows: SeoReportRow[] }) {
  return (
    <div>
      <div className="muted" style={{ fontSize: 12, marginBottom: 12 }}>
        {model.site.domain || ''} · {model.period.label}{model.agency.name ? ` · prepared by ${model.agency.name}` : ''}
      </div>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>What changed</div>
      <ul style={{ margin: '0 0 16px 18px', padding: 0, fontSize: 13 }}>
        {model.changes.map((c) => <li key={c} style={{ marginBottom: 4 }}>{c}</li>)}
      </ul>
      <table className="data-table" style={{ fontSize: 12, width: '100%' }}>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td style={{ fontWeight: 600, paddingLeft: r.label.startsWith('  ') ? 18 : undefined }}>{r.label.trim()}</td>
              <td style={{ textAlign: 'right', fontWeight: 700 }}>{r.value}</td>
              <td className="muted">{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {model.rankings.available && <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>{model.rankings.formula}</div>}
      {(model.movers.up.length > 0 || model.movers.down.length > 0) && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Keywords that moved most</div>
          <ul style={{ margin: '0 0 0 18px', padding: 0, fontSize: 13 }}>
            {model.movers.up.map((k) => <li key={`u-${k.keyword}`}>Up {k.change}: {k.keyword} ({k.from ?? 'not ranked'} to {k.to ?? 'not ranked'})</li>)}
            {model.movers.down.map((k) => <li key={`d-${k.keyword}`}>Down {-k.change}: {k.keyword} ({k.from ?? 'not ranked'} to {k.to ?? 'not ranked'})</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The How often choices, in order (arion-api PUT /seo/reports/schedule takes these). */
export const CADENCE_CHOICES: ReadonlyArray<readonly [SeoReportCadence | 'off', string]> = [
  ['off', 'No scheduled report'],
  ['weekly', 'Every week'],
  ['biweekly', 'Every 2 weeks'],
  ['monthly', 'Every month'],
];

function ScheduleCard({ data, onSave }: { data: SeoReportsResponse; onSave: (cadence: SeoReportCadence | 'off', recipients: string[]) => Promise<void> }) {
  const active = data.schedule && data.schedule.enabled ? data.schedule : null;
  const [cadence, setCadence] = useState<SeoReportCadence | 'off'>(active ? active.cadence : 'off');
  const [who, setWho] = useState((data.schedule?.recipients || []).join(', '));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setCadence(active ? active.cadence : 'off');
    setWho((data.schedule?.recipients || []).join(', '));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.schedule?.scheduleId, data.schedule?.cadence, data.schedule?.enabled, data.schedule?.updatedAt]);

  const save = async () => {
    setSaving(true);
    setErr(null);
    try {
      const list = who.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
      await onSave(cadence, list);
    } catch (e: any) {
      setErr(e?.message || 'The schedule could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Schedule">
      <div style={{ fontSize: 13, marginBottom: 10 }}>{data.scheduleWords}</div>
      {active && active.nextDueOn && <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>Next report: {day(`${active.nextDueOn}T12:00:00Z`)}{active.setBy ? ` · set by ${active.setBy}` : ''}</div>}
      {err && <ErrorBanner message={err} />}
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }} htmlFor="seo-report-cadence">How often</label>
      <select id="seo-report-cadence" value={cadence} onChange={(e) => setCadence(e.target.value as SeoReportCadence | 'off')} style={{ marginBottom: 12 }}>
        {CADENCE_CHOICES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }} htmlFor="seo-report-who">Send it to</label>
      <input id="seo-report-who" type="text" value={who} onChange={(e) => setWho(e.target.value)} placeholder="owner@example.com, manager@example.com" style={{ width: '100%', marginBottom: 4 }} />
      <div className="muted" style={{ fontSize: 11, marginBottom: 12 }}>
        Up to {data.maxRecipients} addresses, separated by commas. {data.recipientsWords || ''}
      </div>
      <button className="btn" disabled={saving} onClick={save}>{saving ? 'Saving...' : 'Save schedule'}</button>
    </Card>
  );
}

export function SeoReports() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const [busy, setBusy] = useState(false);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const hasSeoAddon = selectedSite?.seoAddonTier != null;
  const list = useArionData(
    () => (activeSiteId && hasSeoAddon ? arionApi.getSeoReports(activeSiteId) : Promise.resolve(null)),
    [activeSiteId, hasSeoAddon],
  );
  const preview = useArionData(
    () => (activeSiteId && hasSeoAddon ? arionApi.getSeoReportPreview(activeSiteId) : Promise.resolve(null)),
    [activeSiteId, hasSeoAddon],
  );

  if (!selectedSite) return <EmptyPanel message="No ARION site selected." />;
  if (!hasSeoAddon) {
    return (
      <AddonUpsell
        title="SEO Tools: Add-on not active"
        description="Make SEO reports from your own numbers and send them every week or month."
        price="$49.99"
        planName="Essentials: 25 keywords"
      />
    );
  }
  if (list.loading && !list.data) return <Loading />;

  const keep = async () => {
    if (!activeSiteId) return;
    setBusy(true);
    setActionErr(null);
    try {
      await arionApi.makeSeoReport(activeSiteId);
      list.refetch();
    } catch (e: any) {
      setActionErr(e?.message || 'The report could not be kept.');
    } finally {
      setBusy(false);
    }
  };

  const download = async (reportId: string) => {
    if (!activeSiteId) return;
    setDownloading(reportId);
    setActionErr(null);
    try {
      await arionApi.downloadSeoReportPdf(activeSiteId, reportId);
    } catch (e: any) {
      setActionErr(e?.message || 'The PDF could not be downloaded.');
    } finally {
      setDownloading(null);
    }
  };

  const data = list.data as SeoReportsResponse | null;
  const p = preview.data as { model: SeoReportModel; rows: SeoReportRow[] } | null;

  return (
    <div>
      {list.error && <ErrorBanner message={list.error} />}
      {actionErr && <ErrorBanner message={actionErr} />}

      <Card
        title={p ? p.model.title : 'SEO report'}
        subtitle="The last 30 days, from our own rank checks, site audit, link checks and AI answer checks."
        action={<button className="btn" disabled={busy || !p} onClick={keep}>{busy ? 'Keeping...' : 'Keep this report'}</button>}
      >
        {preview.loading && !p && <Loading message="Making the report..." />}
        {preview.error && <ErrorBanner message={preview.error} />}
        {p && <ReportView model={p.model} rows={p.rows} />}
      </Card>

      {data && (
        <ScheduleCard
          data={data}
          onSave={async (cadence, recipients) => {
            await arionApi.saveSeoReportSchedule(activeSiteId!, cadence, recipients);
            list.refetch();
          }}
        />
      )}

      <Card title="Past reports">
        {!data || data.reports.length === 0 ? (
          <EmptyPanel message="No report has been kept yet. Press Keep this report, or set a schedule." />
        ) : (
          <table className="data-table" style={{ fontSize: 12, width: '100%' }}>
            <thead>
              <tr><th>Period</th><th>Made</th><th>Email</th><th /></tr>
            </thead>
            <tbody>
              {data.reports.map((r) => (
                <tr key={r.reportId}>
                  <td>{day(`${r.periodStart}T12:00:00Z`)} to {day(`${r.periodEnd}T12:00:00Z`)}</td>
                  <td>{day(r.madeAt)}{r.kind === 'scheduled' ? ' · scheduled' : r.madeBy ? ` · by ${r.madeBy}` : ''}</td>
                  <td>{r.state === 'failed' ? (r.error || 'The report could not be made.') : emailWords(r)}</td>
                  <td style={{ textAlign: 'right' }}>
                    {r.state === 'built' && (
                      <button className="btn" disabled={downloading === r.reportId} onClick={() => download(r.reportId)}>
                        {downloading === r.reportId ? 'Downloading...' : 'Download PDF'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <ConsultingUpsell
        headline={`Want ${p?.model.agency.name || 'your agency'} to interpret these reports and recommend next steps? Book a strategy session.`}
        subtext="Expert SEO analysis with actionable recommendations."
        serviceType="SEO Strategy"
        triggerPage="seo-reports"
      />
    </div>
  );
}
