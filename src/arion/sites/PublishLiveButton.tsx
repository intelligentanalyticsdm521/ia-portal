/**
 * arion/sites/PublishLiveButton.tsx — Publish on Brand & Layout's own screens (Pages draft + Publish, approved
 * 9 Dec 2026, decision M4, choice 5: "Brand & Layout, Menus and header/footer changes publish from their own
 * screens with the same Save draft / Publish pair"). Saving there keeps the change on the account (a draft);
 * this button sends it to the live website, with the pages as they are live. Production only.
 */
import { useState } from 'react';
import { useLivePublisher, type PublishWhat } from './useLivePublisher';
import type { StudioNote } from './pagePublish';

export function PublishLiveButton({ siteId, what, label, hint, testId }: { siteId: string; what: PublishWhat; label: string; hint: string; testId: string }) {
  const publisher = useLivePublisher();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<(StudioNote & { error?: boolean }) | null>(null);
  const go = async () => {
    setBusy(true); setSaid(null);
    try { setSaid(await publisher.publish(siteId, what, label)); } catch (e) { setSaid({ text: (e as Error).message || 'That did not publish. Try again.', error: true }); } finally { setBusy(false); }
  };
  return (
    <div data-testid={`${testId}-box`} style={{ display: 'grid', gap: 8, margin: '0 0 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ flex: 1, minWidth: 200, fontSize: 13 }}>{hint}</span>
        <button type="button" data-testid={testId} data-tour={testId} disabled={busy} onClick={() => { void go(); }}
          style={{ minHeight: 40, background: '#0F6CBD', color: '#fff', border: 'none', borderRadius: 6, padding: '0 14px', fontWeight: 700, cursor: busy ? 'wait' : 'pointer' }}>
          {busy ? 'Publishing…' : label}
        </button>
      </div>
      {said && (
        <div role={said.error ? 'alert' : 'status'} data-testid={`${testId}-note`} style={{ fontSize: 13, whiteSpace: 'pre-line', borderRadius: 8, padding: '8px 10px', border: `1px solid ${said.error ? '#FCA5A5' : said.tone === 'live' ? '#0E7A4F' : '#B45309'}`, background: said.error ? '#FEE2E2' : said.tone === 'live' ? '#E5F5EC' : '#FEF3E2' }}>
          {said.text}{said.url && <> <a href={said.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>{said.urlLabel ?? 'Open it'}</a></>}
        </div>
      )}
    </div>
  );
}
