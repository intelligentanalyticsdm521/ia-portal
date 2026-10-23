/**
 * The SEO checks switch on SEO > Rankings (scope
 * SCOPE_SEO_TOOLS_WITHOUT_SERANKING_2026-10-09.md sections 3 and 4).
 *
 * Reads GET /arion/seo/feed/switch and writes PUT /arion/seo/feed/switch
 * (arion-api routes/arion/seoFeed.js). Our own SEO checks come ON with the
 * SEO plan (Brandon, 23 Oct 2026; arion-api migration 097): this is a STOP
 * switch. The agency may pause a website's checks ("Pause checks for this
 * website") and turn them back on ("Turn checks back on"), and sees this
 * month's data bill (canSwitch, button and monthCostUsd come only for the
 * agency); a client's own team sees whether checks are on and when the next
 * one is.
 *
 * Every sentence about the state and the button's words are the server's
 * (label, explained, button), so the wording is said in one place.
 */
import React from 'react';
import { useArionContext } from '../useArionContext';
import type { SeoFeedSwitchResponse } from '../../lib/arionApi';
import { TONE } from '../../config/productTheme';

const money = (n: number) => `$${n.toFixed(2)}`;
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

/** The plain sentence that the checks buy data at the add-on's price. Pure; exported for tests. */
export function buysDataSentence(s: Pick<SeoFeedSwitchResponse, 'tier' | 'everyDays' | 'keywordsCovered' | 'enginesCovered'>): string {
  const plan = s.tier ? `the ${s.tier.charAt(0).toUpperCase()}${s.tier.slice(1)} SEO add-on` : "this website's SEO add-on";
  const what = s.everyDays && s.keywordsCovered && s.enginesCovered
    ? ` Each check reads up to ${s.keywordsCovered} keywords on ${s.enginesCovered} search engine${s.enginesCovered === 1 ? '' : 's'}, every ${s.everyDays} days.`
    : '';
  return `The checks buy ranking data for this website at the price carried in ${plan}; it is never charged to the client.${what}`;
}

/** This month's data bill line, or null when the caller may not see it. Pure; exported for tests. */
export function billLine(s: Pick<SeoFeedSwitchResponse, 'monthCostUsd' | 'capUsd'>): string | null {
  if (typeof s.monthCostUsd !== 'number') return null;
  const cap = typeof s.capUsd === 'number' && s.capUsd > 0 ? ` of the ${money(s.capUsd)} monthly limit` : '';
  return `This month's data bill for this website: ${money(s.monthCostUsd)}${cap}.`;
}

export function RankChecksSwitch({ siteId }: { siteId: string | null }) {
  const { arionApi } = useArionContext();
  const [state, setState] = React.useState<SeoFeedSwitchResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    setState(null);
    setError(null);
    if (!siteId) return undefined;
    (async () => {
      try {
        const s = await arionApi.getSeoFeedSwitch(siteId);
        if (live) setState(s);
      } catch (e: any) {
        if (live) setError(e?.message || 'The rank check switch could not be read.');
      }
    })();
    return () => { live = false; };
    // Read again when the site changes, not when the context object does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId]);

  if (!siteId) return null;
  if (error && !state) {
    return <div data-testid="rank-checks-switch" className={`rounded-md border px-3 py-2 text-xs ${TONE.bad.box} ${TONE.bad.border}`} style={{ marginBottom: 12 }}>{error}</div>;
  }
  if (!state) return null;

  const flip = async () => {
    setSaving(true);
    setError(null);
    try {
      setState(await arionApi.setSeoFeedSwitch(siteId, !state.on));
    } catch (e: any) {
      setError(e?.message || 'The rank check switch could not be changed.');
    } finally {
      setSaving(false);
    }
  };

  const tone = !state.configured ? TONE.warn : state.on ? TONE.ok : TONE.info;
  const bill = billLine(state);

  return (
    <div data-testid="rank-checks-switch" className={`rounded-md border px-3 py-2 text-xs ${tone.box} ${tone.border}`} style={{ marginBottom: 12, display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 240 }}>
        <div style={{ fontWeight: 700, fontSize: 13 }}>{state.label}</div>
        <div style={{ marginTop: 2 }}>{state.explained}</div>
        {state.on && state.nextPullDay && <div style={{ marginTop: 2 }}>Next check: {day(state.nextPullDay)}.</div>}
        {state.canSwitch && <div style={{ marginTop: 4 }}>{buysDataSentence(state)}</div>}
        {bill && <div style={{ marginTop: 4, fontWeight: 600 }} title={state.billWords || undefined}>{bill}</div>}
        {error && <div className={TONE.bad.text} style={{ marginTop: 4 }}>{error}</div>}
      </div>
      {state.canSwitch && (state.button || state.on || state.paused) && (
        <button
          type="button"
          onClick={flip}
          disabled={saving}
          className={`rounded-md border font-semibold ${state.on ? `${TONE.bad.border} ${TONE.bad.text}` : `${TONE.ok.pill} ${TONE.ok.border}`}`}
          style={{ padding: '6px 14px', fontSize: 12, cursor: saving ? 'wait' : 'pointer', opacity: saving ? 0.6 : 1 }}
        >
          {saving ? 'Saving…' : state.button || (state.on ? 'Pause checks for this website' : 'Turn checks back on')}
        </button>
      )}
    </div>
  );
}
