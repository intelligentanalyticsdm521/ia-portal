// AnalyticsNotConnected — A3-1 (2026-07-03)
//
// Shared "Connect Google" empty-state for ARION analytics pages. Before A3-1,
// most analytics sub-tabs (Audience/Content/Conversions/…) rendered a blank
// page when the tenant had not yet connected GA4/GSC — a dead end with no path
// forward. Each GA4-gated page now early-returns this when
// `useAnalyticsData().data.connected === false`, giving the client a single
// clear CTA to the Google connect flow.
//
// The CTA points at the ARION Integrations surface (/app/arion/integrations),
// which hosts the Google (GA4/GSC/GBP) connect flow — NOT /app/settings.
//
// D-PBP-S5-ANALYTICS-CONNECT (29 Nov 2026): Overview and Traffic drew their own copy with "Go to Settings" (to
// /app/settings, not where Google connects) while Audience, Content and Conversions showed this one with the same
// words on all three. Every Website Analytics page now shows this one, with ONE button (Connect Google, to
// Connected Accounts) and its own sentence: what that page shows once Google is connected (ANALYTICS_CONNECT_WORDS).
import React from 'react';
import { ARION_COLORS } from './chartConfig';

/** Each Website Analytics page's sentence: what it shows once Google Analytics is connected. */
export const ANALYTICS_CONNECT_WORDS = Object.freeze({
  overview: 'Connect Google Analytics to see your visits, users, bounce rate and visit length, with where visitors come from and the devices they use.',
  traffic: 'Connect Google Analytics to see where your visitors come from: each channel, referring site and campaign, and when people visit.',
  audience: 'Connect Google Analytics to see who your visitors are: new and returning, their city and country, and the devices and browsers they use.',
  content: 'Connect Google Analytics to see which pages get read: your top pages, the pages people arrive on, and how long they stay.',
  conversions: 'Connect Google Analytics to see what visitors do on your website: form sends, engaged visits and pages per visit, by source.',
  crossPlatform: 'Connect Google Analytics and Search Console to see sessions, users, channels and search performance here.',
} as const);
export type AnalyticsPage = keyof typeof ANALYTICS_CONNECT_WORDS;
/** Where Connect Google goes: Connected Accounts, where the Google Analytics card's Connect is. */
export const ANALYTICS_CONNECT_HREF = '/app/settings/integrations';

/** Which connection supplies which figure, said on every Website Analytics page that is not connected (Codex, 8 Dec 2026). */
export const ANALYTICS_FIGURES_WORDS = 'Visits and users come from Google Analytics. Search clicks and your average position in Google come from Search Console. Both are connected with Connect Google, and each page then shows a reporting period you can change. Until then the figures show a dash.';

/** The status line every Website Analytics page shows when Google is not connected: the connection and the period it will cover (Codex phone regrade, 9 Dec 2026). */
export const ANALYTICS_STATUS_WORDS = 'Google Analytics: not connected. Reporting period: the last 30 days once connected, and you can change it.';

/** What happens after Connect Google (Codex phone r3, 9 Dec 2026). */
export const ANALYTICS_AFTER_WORDS = 'Connect Google opens Connected Accounts. Press Connect on the Google Analytics card and sign in to Google; this page then fills in with the last 30 days.';

/** What the owner can open now, without Google (Codex phone r4, 9 Dec 2026): each row is a page that has its own figures. */
export const ANALYTICS_WITHOUT_GOOGLE = Object.freeze([
  { key: 'speed', label: 'Site speed', hint: 'How fast your home page loads and how big it is. Needs no Google account.', href: '/app/services/arion_website_performance_cache' },
  { key: 'hosting', label: 'Hosting', hint: 'Your websites, their plan and their status.', href: '/app/services/arion_dashboard?tab=hosting' },
  { key: 'search', label: 'Search Console', hint: 'Not connected yet: the same Connect Google button connects it, and search clicks and position then appear on the Dashboard.', href: ANALYTICS_CONNECT_HREF },
] as const);

export function AnalyticsNotConnected({
  page = 'crossPlatform',
  title = 'Connect Google Analytics',
  body,
}: { page?: AnalyticsPage; title?: string; body?: string }) {
  const words = body ?? ANALYTICS_CONNECT_WORDS[page];
  return (
    <div style={{ padding: '48px 16px', textAlign: 'center' }}>
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: '#0B1C24' }}>{title}</div>
      <div data-testid="analytics-status" style={{ maxWidth: 420, margin: '0 auto 12px' }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', margin: '0 0 10px' }}>{ANALYTICS_STATUS_WORDS}</p>
        <a
          data-testid="analytics-connect-google"
          href={ANALYTICS_CONNECT_HREF}
          style={{
            display: 'inline-block',
            padding: '8px 24px',
            fontSize: 13,
            fontWeight: 500,
            background: ARION_COLORS.sky,
            color: '#fff',
            borderRadius: 6,
            textDecoration: 'none',
          }}
        >
          Connect Google
        </a>
        <p data-testid="analytics-after-connect" style={{ fontSize: 12, color: '#5A7A8A', margin: '8px 0 0' }}>{ANALYTICS_AFTER_WORDS}</p>
      </div>
      <p data-testid="analytics-connect-words" style={{ fontSize: 13, color: '#5A7A8A', maxWidth: 420, margin: '0 auto 8px' }}>{words}</p>
      <div data-testid="analytics-without-google" style={{ maxWidth: 420, margin: '16px auto 0', textAlign: 'left' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#0B1C24', marginBottom: 6 }}>You can still look at</div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, border: '1px solid #E2E8F0', borderRadius: 8, background: '#fff' }}>
          {ANALYTICS_WITHOUT_GOOGLE.map((r, i) => (
            <li key={r.key} style={{ borderTop: i ? '1px solid #E2E8F0' : 'none' }}>
              <a href={r.href} data-testid={`analytics-alt-${r.key}`} style={{ display: 'block', minHeight: 44, padding: '8px 12px', textDecoration: 'none', color: '#0B1C24' }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{r.label} &rarr;</span>
                <span style={{ display: 'block', fontSize: 12, color: '#5A7A8A' }}>{r.hint}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p data-testid="analytics-figures-words" style={{ fontSize: 12, color: '#5A7A8A', maxWidth: 460, margin: '8px auto 0' }}>{ANALYTICS_FIGURES_WORDS}</p>
    </div>
  );
}

export default AnalyticsNotConnected;
