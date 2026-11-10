import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { useSeoExtras, type NextSteps } from './seoExtrasApi';
import { brandColor } from "../../../config/brand";

/**
 * SEO > Overview > "What to do next" (SCOPE_ARION_REDESIGN step 3; the
 * replacement read-through's extra 9). Three to five actions in plain words,
 * each with its evidence and the button that does it. The actions are chosen
 * and ranked by the Intelligence Layer's own rules from this business's own
 * data; a model only words them (arion-api lib/seoExtras/nextSteps.js).
 */
export function SeoNextSteps() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const navigate = useNavigate();
  const { data, loading, error } = useArionData<NextSteps | null>(
    () => (activeSiteId ? api.nextSteps(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );
  return (
    <section data-tour="seo-next-steps" aria-label="What to do next" style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0B1C24', margin: 0 }}>What to do next</h2>
        <span style={{ fontSize: 11, color: '#5A7A8A' }}>Chosen by ARION IL from your own data</span>
      </div>
      {loading && <div style={{ fontSize: 12, color: '#5A7A8A' }}>Looking at your latest checks…</div>}
      {!loading && error && <div style={{ fontSize: 12, color: '#B42318' }}>{error}</div>}
      {!loading && !error && data && data.steps.length === 0 && (
        <div style={{ fontSize: 12, color: '#5A7A8A' }}>{data.note || 'Nothing needs doing right now.'}</div>
      )}
      {!loading && !error && data && data.steps.length > 0 && (
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
          {data.steps.map((s, i) => (
            <li key={s.id} style={{ display: 'grid', gridTemplateColumns: '28px 1fr auto', gap: 10, alignItems: 'center', background: '#F8FAFC', borderRadius: 8, padding: '10px 12px' }}>
              <span aria-hidden style={{ width: 24, height: 24, borderRadius: 12, background: brandColor('#0C4A60'), color: '#fff', fontSize: 12, fontWeight: 700, display: 'grid', placeItems: 'center' }}>{i + 1}</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24' }}>{s.title}</div>
                <div style={{ fontSize: 12, color: '#3A5563', marginTop: 2, lineHeight: 1.5 }}>{s.why}</div>
                {s.evidence.length > 0 && <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 3 }}>From: {s.evidence.join(' · ')}</div>}
              </div>
              <button type="button" className="abtn" style={{ fontSize: 12, padding: '7px 12px', minHeight: 36, whiteSpace: 'nowrap' }} onClick={() => navigate(s.link)}>
                {s.button} <ArrowRight size={12} style={{ verticalAlign: '-2px' }} />
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default SeoNextSteps;
