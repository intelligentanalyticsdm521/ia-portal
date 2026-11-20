import { Link } from 'react-router-dom';
import { Card } from './Ui';

/**
 * What a WordPress-only screen shows on a Website Studio (static) site instead of the WordPress checks.
 * A Studio site has no plugin and no WordPress server, so "plugin out of date", "Plugin not reachable" and
 * "we could not confirm your server" are not true of it and must not appear (Brandon 20 Nov 2026,
 * D-PROD-1120-ARION-WP-SCREENS-ON-STUDIO-SITE). It says what applies and where to go.
 */
export function StudioSiteNotice({ title, children, to, toLabel }: {
  title: string; children: React.ReactNode; to?: string; toLabel?: string;
}) {
  return (
    <Card title={title}>
      <div data-testid="studio-site-notice" style={{ fontSize: 13, lineHeight: 1.7 }}>
        {children}
        {to && toLabel && <div style={{ marginTop: 10 }}><Link className="abtn abtn-sky" to={to}>{toLabel}</Link></div>}
      </div>
    </Card>
  );
}
