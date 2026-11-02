/**
 * arion/sites/StaticSiteOverview.tsx — Website > Overview for a website we
 * publish as static files (found clicking ARION sites piece 6: the overview
 * showed "IA Plugin not reachable" and WordPress-only tiles with no data for a
 * site that has no WordPress). What is true of this website:
 *
 *   Live now      the version, when, how many files, the address
 *   Content       its pages (the design's) and posts (published, drafts)
 *   Hosting       up or down, uptime this month, the certificate
 *   Quick ways    build pages, write a post, redirects
 *
 * The inquiries card (with this month's spam line) stays below, as on every site.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/Ui';
import { useSiteOps, type HostingHealth, type PostsState, type PublishingState, longDate } from './siteOpsApi';
import { readDraft } from './siteEnv';
import { useBuilderBusinessId } from './SitePublishBar';
import type { DesignSite } from '../../design/schema';

const tile: React.CSSProperties = { border: '1px solid var(--border, #E2E8F0)', borderRadius: 10, padding: 14, display: 'grid', gap: 4, background: 'var(--surface, #fff)' };
const big: React.CSSProperties = { fontSize: 22, fontWeight: 700, color: 'var(--text-primary, #0B1C24)' };
const small: React.CSSProperties = { fontSize: 12, color: 'var(--text-muted, #5A7A8A)' };
const label: React.CSSProperties = { fontSize: 11, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--text-muted, #5A7A8A)' };

export function StaticSiteOverview({ siteId }: { siteId: string }) {
  const ops = useSiteOps();
  const business = useBuilderBusinessId();
  const [pub, setPub] = useState<PublishingState | null>(null);
  const [health, setHealth] = useState<HostingHealth | null>(null);
  const [posts, setPosts] = useState<PostsState | null>(null);
  const [design, setDesign] = useState<DesignSite | null>(null);

  useEffect(() => {
    let live = true;
    setPub(null); setHealth(null); setPosts(null); setDesign(null);
    ops.publishing(siteId).then((v) => { if (live) setPub(v); }).catch(() => {});
    ops.hostingHealth(siteId).then((v) => { if (live) setHealth(v); }).catch(() => {});
    ops.postsState(siteId).then((v) => { if (live) setPosts(v); }).catch(() => {});
    // The account's copy (what Publish sends); a copy only in this browser when the account has none.
    ops.getDesign(siteId, 'production').then((d) => { if (live) setDesign(d?.design ? (d.design as DesignSite) : readDraft(business, siteId, 'production')); }).catch(() => { if (live) setDesign(readDraft(business, siteId, 'production')); });
    return () => { live = false; };
  }, [ops, siteId, business]);

  const live = pub?.live?.production ?? null;
  const target = pub?.targets.find((t) => t.env === 'production') ?? null;
  const shown = (posts?.posts ?? []).filter((p) => !p.trashed);
  const published = shown.filter((p) => p.status === 'published').length;
  const drafts = shown.filter((p) => p.status === 'draft').length;
  const pages = design?.pages?.length ?? null;
  const status = health?.status ?? null;

  return (
    <div data-testid="static-overview" style={{ display: 'grid', gap: 14, marginBottom: 14 }}>
      <Card title="Your website" subtitle="Published as fast, plain files: no WordPress to look after.">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          <div style={tile} data-testid="overview-live">
            <span style={label}>Live now</span>
            <span style={big}>{live ? `Version ${live.version}` : '--'}</span>
            <span style={small}>{live ? `Published ${longDate(live.at)}, ${live.files} files` : 'Not published yet'}</span>
            {target?.publicUrl && <a href={target.publicUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12 }}>Open it</a>}
          </div>
          <div style={tile} data-testid="overview-pages">
            <span style={label}>Pages</span>
            <span style={big}>{pages ?? '--'}</span>
            <span style={small}>Built in the Design Builder</span>
          </div>
          <div style={tile} data-testid="overview-posts">
            <span style={label}>Posts</span>
            <span style={big}>{posts ? published : '--'}</span>
            <span style={small}>{posts ? `published${drafts ? `, ${drafts} draft${drafts === 1 ? '' : 's'}` : ''}` : ''}</span>
          </div>
          <div style={tile} data-testid="overview-hosting">
            <span style={label}>Hosting</span>
            <span style={{ ...big, color: status === 'up' ? '#15803D' : status === 'down' ? '#B91C1C' : 'var(--text-primary, #0B1C24)' }}>{status === 'up' ? 'Up' : status === 'down' ? 'Down' : '--'}</span>
            <span style={small}>{health?.uptimeMonth.percent != null ? `${health.uptimeMonth.percent}% this month` : 'Uptime not checked yet'}{health?.certificate.daysLeft != null ? ` · certificate ${health.certificate.daysLeft} days left` : ''}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, fontSize: 13 }}>
          <Link to="/app/services/arion_website_pages">Build and publish pages</Link>
          <span aria-hidden="true">·</span>
          <Link to="/app/services/arion_website_posts">Write a post</Link>
          <span aria-hidden="true">·</span>
          <Link to="/app/services/arion_seo_redirects">Redirects &amp; 404s</Link>
          <span aria-hidden="true">·</span>
          <Link to="/app/services/arion_hosting_overview">Hosting</Link>
        </div>
      </Card>
    </div>
  );
}
