/**
 * arion/sites/SpamStoppedLine.tsx — one line on Website > Overview's
 * inquiries card (Brandon, 22 Oct 2026): "This month: 42 received · 31 spam
 * stopped · 1 got through". "Got through" = passed the checks and later marked
 * spam by you or by IA. Read from arion-api /arion/sites/:id/spam-summary.
 */
import { useEffect, useState } from 'react';
import { useSiteOps, type SpamSummary } from './siteOpsApi';

export function SpamStoppedLine({ siteId }: { siteId: string }) {
  const ops = useSiteOps();
  const [s, setS] = useState<SpamSummary | null>(null);
  useEffect(() => {
    let live = true;
    setS(null);
    const read = () => ops.spamSummary(siteId).then((v) => { if (live) setS(v); }).catch(() => { /* the inquiries card stands without the line */ });
    read();
    // A message marked spam (or not) on the inquiries card below: count again.
    const onMarked = (e: Event) => { if ((e as CustomEvent).detail?.siteId === siteId) read(); };
    window.addEventListener('ia:spam-marked', onMarked);
    return () => { live = false; window.removeEventListener('ia:spam-marked', onMarked); };
  }, [ops, siteId]);
  if (!s) return null;
  const m = s.month;
  return (
    <div data-testid="spam-stopped-line" style={{ fontSize: 13, color: 'var(--text-muted, #5A7A8A)', margin: '0 0 8px' }}>
      <strong style={{ color: 'var(--text-primary, #0B1C24)' }}>This month:</strong>{' '}
      {m.received.toLocaleString()} received · {m.stopped.toLocaleString()} spam stopped · {m.leaked.toLocaleString()} got through
      {m.leaked > 0 && <span title="Messages that passed the checks and were later marked as spam."> (marked spam later)</span>}
    </div>
  );
}
