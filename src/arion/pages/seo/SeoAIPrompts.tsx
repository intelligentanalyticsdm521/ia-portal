/**
 * SEO — AI Prompts, on OUR tables (SEO without the old tracker, run 2,
 * 16 Oct 2026; scope SCOPE_SEO_TOOLS_WITHOUT_SERANKING sections 3 and 5.5).
 *
 * The questions our AI answer runner asks for this site (arion.seo_prompt),
 * and on each engine the plan includes the latest check (arion.seo_ai_answer):
 * named or not, where, whether the site's own page was cited, the day it was
 * checked and the day it is next due. Read from arion-api
 * GET /arion/seo/ai-prompts/ours; add, remove and copy through the same
 * route (routes/arion/seoAi.js).
 *
 *   - Starter / Essentials: no AI checks
 *   - Growth:    up to 5 prompts, each asked on Google AI Overviews and Google AI Mode
 *   - Authority: the same 5, also on ChatGPT, Gemini and Claude
 *   - Weekly at most (Brandon, 11 Oct 2026); never daily. Perplexity is never an engine.
 *
 * The earlier tracker keeps running beside this for a month; a site whose
 * prompts were set there can copy them here in one click. Words are in
 * seoAiWords.ts.
 */
import React from 'react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { Card, AddonUpsell, EmptyPanel, Loading, InfoCard, ErrorBanner, WarnNotice } from '../../components/Ui';
import type { SeoAiPromptsOursResponse } from '../../../lib/arionApi';
import { SEO_ADDON_REQUIRED } from '../../../lib/arionApi';
import { productColor, TONE } from '../../../config/productTheme';
import {
  PROMPTS_TITLE, PROMPTS_INTRO, PROMPTS_TIERS, PROMPTS_UPSELL, IMPORT_BUTTON, IMPORT_INTRO, FULL_WORDS,
  ADD_BUTTON, REMOVE_BUTTON, checkWords,
} from './seoAiWords';

const TONE_CLASS = { ok: TONE.ok.pill, warn: TONE.warn.pill, info: TONE.info.box, none: '' } as const;

export function SeoAIPrompts() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const [refreshKey, setRefreshKey] = React.useState(0);
  const { data, loading, errorCode, error } = useArionData(
    () => (activeSiteId ? arionApi.getAiPromptsOurs(activeSiteId) : Promise.resolve(null)),
    [activeSiteId, refreshKey],
  );

  const [newPrompt, setNewPrompt] = React.useState('');
  const [busy, setBusy] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No ARION site selected." />;

  const r = data as SeoAiPromptsOursResponse | null;
  const hasSeoAddon = selectedSite?.seoAddonTier != null && errorCode !== SEO_ADDON_REQUIRED;
  if (!hasSeoAddon) {
    return <AddonUpsell title="SEO Tools — Add-on not active" description={PROMPTS_UPSELL} price="$99.99" planName="Growth" />;
  }
  if (!r) return <ErrorBanner message={error || 'The AI prompts could not be read just now.'} />;

  const tier = (r.tier || selectedSite?.seoAddonTier || '').toLowerCase();
  const tierWord = tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : 'none';
  if (r.cap === 0) {
    return (
      <Card>
        <h2 style={{ marginTop: 0 }}>{PROMPTS_TITLE}</h2>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>{PROMPTS_TIERS} Your plan ({tierWord}) does not include them.</p>
        <AddonUpsell title="Upgrade for AI search tracking" description={PROMPTS_UPSELL} price="$99.99" planName="Growth" />
      </Card>
    );
  }

  const full = r.prompts.length >= r.cap;
  const canAdd = !!newPrompt.trim() && !busy && !full;

  async function run(label: string, fn: () => Promise<unknown>, done?: (v: any) => void) {
    setBusy(label);
    setActionError(null);
    setNotice(null);
    try {
      const v = await fn();
      done?.(v);
      setRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  const button = (disabled: boolean): React.CSSProperties => ({
    padding: '0.5rem 1rem', background: productColor('arion'), color: 'white', border: 'none', borderRadius: 6,
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1, fontWeight: 500,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <InfoCard title={PROMPTS_TITLE}>
        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.875rem' }}>
          <span><strong>Site:</strong> {selectedSite?.primaryDomain || '—'}</span>
          <span><strong>Plan:</strong> {tierWord}</span>
          <span><strong>Prompts:</strong> {r.prompts.length} of {r.cap}</span>
          <span><strong>Engines:</strong> {r.engines.map((e) => e.label).join(', ') || '—'}</span>
          <span><strong>How often:</strong> {r.cadenceWords}</span>
        </div>
      </InfoCard>

      {r.feed?.message && <WarnNotice>{r.feed.message}</WarnNotice>}
      {r.tierGated && <WarnNotice>Your plan does not include AI prompts on this site. The list below is kept but not asked.</WarnNotice>}

      <Card>
        <h2 style={{ marginTop: 0, marginBottom: '0.5rem' }}>Add a prompt</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 0 }}>{PROMPTS_INTRO}</p>
        <textarea
          value={newPrompt}
          onChange={(e) => setNewPrompt(e.target.value)}
          placeholder='e.g. "Who are the best plumbers in my town?"'
          rows={3}
          maxLength={500}
          aria-label="New prompt"
          style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: 6, fontSize: '0.95rem', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{full ? FULL_WORDS(r.cap) : `${r.cap - r.prompts.length} of ${r.cap} left`}</span>
          <button
            type="button"
            disabled={!canAdd}
            style={button(!canAdd)}
            onClick={() => run('add', () => arionApi.addAiPromptOurs(activeSiteId!, newPrompt.trim()), () => setNewPrompt(''))}
          >
            {busy === 'add' ? 'Adding…' : ADD_BUTTON}
          </button>
        </div>
        {actionError && <div style={{ marginTop: '0.75rem' }}><ErrorBanner message={actionError} /></div>}
        {notice && <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>{notice}</p>}
      </Card>

      {r.prompts.length === 0 && r.hasOldTracker && (
        <Card>
          <p style={{ marginTop: 0, fontSize: '0.875rem' }}>{IMPORT_INTRO}</p>
          <button
            type="button"
            disabled={!!busy}
            style={button(!!busy)}
            onClick={() => run('import', () => arionApi.importAiPromptsOurs(activeSiteId!), (v) => setNotice(v?.added ? `${v.added} prompt${v.added === 1 ? '' : 's'} copied.` : (v?.message || 'No prompts were copied.')))}
          >
            {busy === 'import' ? 'Copying…' : IMPORT_BUTTON}
          </button>
        </Card>
      )}

      <Card>
        <h2 style={{ marginTop: 0, marginBottom: '0.5rem', fontSize: '1.05rem' }}>Prompts and their latest checks</h2>
        {r.prompts.length === 0 ? (
          <EmptyPanel message="No prompts yet. Add the questions your customers would ask." />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem' }}>Prompt</th>
                  {r.engines.map((e) => <th key={e.key} style={{ padding: '0.5rem' }}>{e.label}</th>)}
                  <th style={{ padding: '0.5rem' }} />
                </tr>
              </thead>
              <tbody>
                {r.prompts.map((p) => (
                  <tr key={p.promptId} style={{ borderTop: '1px solid var(--border, rgba(0,0,0,0.08))', verticalAlign: 'top' }}>
                    <td style={{ padding: '0.5rem', maxWidth: 360 }}>{p.prompt}</td>
                    {r.engines.map((e) => {
                      const w = checkWords(p.engines[e.key]);
                      return (
                        <td key={e.key} style={{ padding: '0.5rem', minWidth: 140 }}>
                          <span className={`rounded px-2 py-0.5 text-xs font-medium ${TONE_CLASS[w.tone]}`}>{w.main}</span>
                          {w.sub && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>{w.sub}</div>}
                        </td>
                      );
                    })}
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                      <button
                        type="button"
                        disabled={!!busy}
                        className={`rounded border px-2 py-1 text-xs ${TONE.bad.text} ${TONE.bad.border}`}
                        style={{ background: 'transparent', cursor: busy ? 'not-allowed' : 'pointer' }}
                        onClick={() => run(`remove:${p.promptId}`, () => arionApi.removeAiPromptOurs(activeSiteId!, p.promptId))}
                      >
                        {busy === `remove:${p.promptId}` ? 'Removing…' : REMOVE_BUTTON}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default SeoAIPrompts;
