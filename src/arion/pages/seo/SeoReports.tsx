import { useNavigate } from 'react-router-dom';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { Card, AddonUpsell, EmptyPanel, Loading, ConsultingUpsell, InfoCard } from '../../components/Ui';

// The five report cards stay. Each used to carry a "Generate Report" button
// with no handler (scope section 6, item 14); scheduled per-client reports and
// a PDF are built later (scope section 7, Phase 3), so until then each card
// opens the live page that already holds the same numbers, and the page says
// so in one sentence.
const SEO_REPORTS = [
  { title: 'Weekly Ranking Summary', description: 'Position changes for all tracked keywords over the past 7 days.', page: 'arion_seo_rankings', pageLabel: 'Rankings' },
  { title: 'Monthly SEO Overview', description: 'Visibility, traffic, and ranking trends for the month.', page: 'arion_seo_overview', pageLabel: 'SEO Overview' },
  { title: 'Site Audit Report', description: 'Full technical SEO audit with prioritized fix recommendations.', page: 'arion_seo_site_audit', pageLabel: 'Site Audit' },
  { title: 'Competitor Comparison', description: 'Side-by-side keyword and visibility comparison with competitors.', page: 'arion_seo_competitors', pageLabel: 'Competitors' },
  { title: 'Backlink Profile', description: 'New and lost backlinks and referring domains.', page: 'arion_seo_competitors', pageLabel: 'Competitors' },
];

export function SeoReports() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const navigate = useNavigate();

  const { data: seo, loading: seoLoading } = useArionData(
    () => activeSiteId ? arionApi.getSeo(activeSiteId) : Promise.resolve(null),
    [activeSiteId]
  );

  if (seoLoading) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No ARION site selected." />;

  const s = seo as Record<string, any> | null;
  const connected = s?.connected === true;
  const hasSeoAddon = selectedSite?.seoAddonTier != null;

  if (!connected && !hasSeoAddon) {
    return (
      <AddonUpsell
        title="SEO Tools — Add-on not active"
        description="Generate detailed SEO reports to share with your team or clients."
        price="$24.99"
        planName="Starter — 10 keywords"
      />
    );
  }

  return (
    <div>
      <InfoCard title="SEO Reports">
        Report scheduling and PDF downloads are coming; until then, each card below opens the page that already shows those numbers.
      </InfoCard>
      <Card title="SEO Reports">
        <div className="grid2">
          {SEO_REPORTS.map((r) => (
            <Card key={r.title} title={r.title}>
              <div className="muted" style={{ fontSize: 12 }}>{r.description}</div>
              <button className="btn" style={{ marginTop: 12 }} onClick={() => navigate(`/app/services/${r.page}`)}>
                Open {r.pageLabel}
              </button>
            </Card>
          ))}
        </div>
      </Card>

      <ConsultingUpsell
        headline="Want IA to interpret these reports and recommend next steps? Book a strategy session."
        subtext="Expert SEO analysis with actionable recommendations."
        serviceType="SEO Strategy"
        triggerPage="seo-reports"
      />
    </div>
  );
}
