// ArgusBalanceBadge — the header's usage meter
// (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 2, 21 Oct 2026).
//
// Customers never see credits: the pill says "AI usage 62%", the dialog says
// "62% used this month" (oliver-api GET /argus/credits/balance used_percent,
// argus.sp_balance: the month's plan first, then boosts) and links to
// Settings -> AI and agent usage. At 100% it says work waits, never that
// anything is charged. No polling; it reads again when the tab comes back.
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useOliverApi } from '../hooks/useOliverApi';
import { IadmModal, CORE_BLUE } from './IadmModal';
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE, usageFullWords, usedPercent, usedWords, hasNoPool, type CreditBalance } from '../lib/usagePlan';

// Warn at most once per session so the endpoint failure is visible in the
// console without spamming on every focus refetch.
let warnedOnce = false;

export function ArgusBalanceBadge() {
  const api = useOliverApi();
  const navigate = useNavigate();
  const [data, setData] = useState<CreditBalance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!api.ready) return;
    try {
      setData(await api.get<CreditBalance>('/argus/credits/balance'));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  // Focus refetch — keeps the meter fresh without polling.
  useEffect(() => {
    function onFocus() { load(); }
    function onVisible() { if (document.visibilityState === 'visible') load(); }
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const icon = (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" strokeLinejoin="round" />
    </svg>
  );

  if (error || !data) {
    if (!warnedOnce) {
      warnedOnce = true;
      console.warn('[ArgusBalanceBadge] AI usage unavailable, showing placeholder.', error ?? '(no data)');
    }
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-400" title="AI usage unavailable">
        {icon}
        <span>AI usage</span>
      </span>
    );
  }

  const pct = usedPercent(data);
  const none = hasNoPool(data);
  const full = usageFullWords(data);
  const pillCls = full ? 'bg-rose-50 text-rose-900 border-rose-200'
    : pct !== null && pct >= 80 ? 'bg-amber-100 text-amber-900 border-amber-300'
      : 'bg-emerald-50 text-emerald-900 border-emerald-200';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${pillCls} hover:opacity-90`}
        title={usedWords(data)}
        data-usage-pill
      >
        {icon}
        {/* The old words (AI usage, then Pro) read as being on Pro; the pill means the plan needs Pro (its own label says so; UAT click 13 Dec 2026). */}
        <span>{none ? 'AI needs Pro' : `AI usage ${pct === null ? '—' : `${pct}%`}`}</span>
      </button>

      {/* Rendered on the page body: the header's stacking context put the dialog under the side menu (dev click, 21 Oct 2026). */}
      {createPortal(<IadmModal
        open={open}
        onClose={() => setOpen(false)}
        product="argus"
        eyebrow="AI AND AGENT USAGE"
        title={usedWords(data)}
        subtitle={data.renewal_date ? `Starts again on ${data.renewal_date}` : undefined}
        size="confirm"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Close
            </button>
            <button
              type="button"
              onClick={() => { setOpen(false); navigate(USAGE_PLAN_ROUTE); }}
              className="rounded px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              style={{ background: CORE_BLUE }}
            >
              {USAGE_PLAN_TITLE}
            </button>
          </>
        }
      >
        <div className="space-y-3 px-5 py-4">
          {pct !== null && !none && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="AI and agent usage this month">
              <div className={`h-full ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
            </div>
          )}
          {full && <p className="text-xs font-semibold text-rose-800" role="alert">{full}</p>}
          <p className="text-xs text-slate-500">Every agent, the AI in your builders, IDA Advanced and your insights use one pool. See what each used, and add more, on {USAGE_PLAN_TITLE}.</p>
        </div>
      </IadmModal>, document.body)}
    </>
  );
}
