import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { AddonUpsell, DetailsModal } from '../../components/Ui';
import { isLocked, shortDay, useSeoExtras, type LinkAsk, type Mention, type SiteMentions } from './seoExtrasApi';
import { brandColor } from "../../../config/brand";

/** The lists whose rows are fixed by asking someone for a link (or a correction). */
const ASK_WORD: Record<string, string> = {
  ai_source_skip: 'Ask to be included',
  named_not_linked: 'Ask for the link',
  wrong_place: 'Ask to fix the link',
  wrong_details: 'Ask to fix the details',
  mention_gap: 'Ask to be included',
};

/**
 * SEO > Links & Mentions > the mention finder (SCOPE_ARION_REDESIGN step 3;
 * the replacement read-through, section 3.1 and extras 1 to 3). Five lists of
 * pages on the web, each row with an "ask for the link" email the OWNER sends
 * from their own mailbox; nothing is sent by ARION. The web searches run on the
 * plan's cadence inside the month's data cap (arion-api lib/seoMentions).
 */
export function SeoMentionFinder() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const [showDone, setShowDone] = React.useState(false);
  const [asking, setAsking] = React.useState<Mention | null>(null);
  const [busy, setBusy] = React.useState<number | null>(null);
  const [note, setNote] = React.useState<string | null>(null);
  const { data, loading, error, refetch } = useArionData(
    () => (activeSiteId ? api.mentions(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );
  if (loading && !data) return <div style={{ fontSize: 12, color: '#5A7A8A' }}>Loading the mention finder…</div>;
  if (error) return <div style={{ fontSize: 12, color: '#B42318' }}>{error}</div>;
  if (!data) return null;
  // Below Authority (Brandon, 22 Oct 2026: the Mentions tab is Authority only):
  // the plan card, never an error.
  if (isLocked(data)) {
    return (
      <AddonUpsell
        title="Mentions come with the SEO Authority plan"
        description={`The mention finder: pages that name you without a link, link to the wrong place or print the wrong phone, name your competitors but not you, and pages AI answers cite that skip you, each with an email asking for the link. It needs ${data.needs}.`}
        price="$199.99"
        planName="Authority"
      />
    );
  }
  const m = data as SiteMentions;

  const setStatus = async (row: Mention, status: Mention['status']) => {
    if (!activeSiteId) return;
    setBusy(row.id); setNote(null);
    try { await api.setMentionStatus(activeSiteId, row.id, status); refetch(); } catch (e: any) { setNote(e?.message || 'That did not save.'); } finally { setBusy(null); }
  };

  const runLine = (label: string, r: SiteMentions['runs']['own']) => (r.cadence ? `${label}: ${r.cadence}${r.lastRun ? `, last ${shortDay(r.lastRun)}` : ', not run yet'}${r.nextRun ? `, next ${shortDay(r.nextRun)}` : ''}` : null);
  const status = !m.feedReady ? 'The data feed account is not set up yet, so the web searches do not run. Pages AI answers cite are still read.'
    : !m.switchedOn ? 'Rank checks are switched off for this website, so the mention finder does not run. Your agency switches them on from Rankings.' : null;

  return (
    <section aria-label="Mention finder" data-tour="seo-mention-finder" style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0B1C24', margin: 0 }}>Mention finder</h2>
        <label style={{ fontSize: 12, color: '#3A5563', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show asked, fixed and not-for-us
        </label>
      </div>
      <div style={{ fontSize: 11, color: '#5A7A8A', marginBottom: 10 }}>
        {[runLine('Your name', m.runs.own), runLine('Competitors\' names', m.runs.gap), runLine('AI sources', m.runs.ai)].filter(Boolean).join(' · ')}. You send every email yourself; nothing goes out by itself.
      </div>
      {status && <Box>{status}</Box>}
      {note && <div role="alert" style={{ fontSize: 12, color: '#B42318', marginBottom: 8 }}>{note}</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        {m.lists.map((l) => {
          const items = l.items.filter((x) => showDone || x.status === 'open');
          return (
            <div key={l.kind} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <h3 style={{ fontSize: 13, fontWeight: 700, margin: 0, color: '#0B1C24' }}>{l.title}</h3>
                <span style={{ fontSize: 11, color: l.open ? '#B54708' : '#5A7A8A', fontWeight: 600 }}>{l.open} to do</span>
              </div>
              <div style={{ fontSize: 11, color: '#5A7A8A', margin: '2px 0 8px' }}>{l.why}</div>
              {items.length === 0 ? (
                <div style={{ fontSize: 12, color: '#5A7A8A' }}>{l.items.length ? 'Nothing left to do here.' : 'None found yet.'}</div>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }}>
                  {items.map((x) => (
                    <li key={x.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'center', background: '#F8FAFC', borderRadius: 8, padding: '8px 10px' }}>
                      <div style={{ minWidth: 0 }}>
                        <a href={x.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, fontWeight: 600, color: brandColor('#0C4A60'), wordBreak: 'break-word' }}>
                          {x.title || x.domain} <ExternalLink size={11} style={{ verticalAlign: '-1px' }} />
                        </a>
                        <div style={{ fontSize: 11, color: '#5A7A8A' }}>{x.domain} · found {shortDay(x.firstSeen)}{x.status !== 'open' ? ` · ${x.statusWords}${x.changedBy ? ` (${x.changedBy})` : ''}` : ''}</div>
                        <div style={{ fontSize: 12, color: '#3A5563', marginTop: 2 }}>{x.detail}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {(x.status === 'open' || x.status === 'asked') && (
                          <button type="button" className="abtn" style={{ fontSize: 12, padding: '6px 10px', minHeight: 32 }} onClick={() => setAsking(x)} disabled={busy === x.id}>
                            {ASK_WORD[x.kind]}
                          </button>
                        )}
                        {x.status === 'open' && (
                          <button type="button" className="abtn" style={btnQuiet} onClick={() => setStatus(x, 'dismissed')} disabled={busy === x.id}>Not for us</button>
                        )}
                        {x.status !== 'open' && (
                          <button type="button" className="abtn" style={btnQuiet} onClick={() => setStatus(x, 'open')} disabled={busy === x.id}>Back to the list</button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {asking && activeSiteId && (
        <AskModal siteId={activeSiteId} row={asking} onClose={() => setAsking(null)} onSent={async () => { await setStatus(asking, 'asked'); setAsking(null); }} />
      )}
    </section>
  );
}

function AskModal({ siteId, row, onClose, onSent }: { siteId: string; row: Mention; onClose: () => void; onSent: () => void }) {
  const api = useSeoExtras();
  const [draft, setDraft] = React.useState<LinkAsk | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  // One draft per opening (the model is metered): React's development double
  // effect must not ask twice, so the request is kept and shared.
  const asked = React.useRef<Promise<LinkAsk> | null>(null);
  React.useEffect(() => {
    let alive = true;
    if (!asked.current) asked.current = api.askForLink(siteId, row.id);
    asked.current.then((d) => { if (alive) setDraft(d); }).catch((e) => { if (alive) setErr(e?.message || 'The email could not be written.'); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, row.id]);
  const copy = async () => {
    if (!draft) return;
    try { await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <DetailsModal open onClose={onClose} title={ASK_WORD[row.kind]}>
      <div style={{ fontSize: 12, color: '#3A5563', marginBottom: 8 }}>
        For <a href={row.url} target="_blank" rel="noopener noreferrer">{row.title || row.domain}</a>. Read it, change anything you like, and send it from your own email.
      </div>
      {err && <div role="alert" style={{ fontSize: 12, color: '#B42318' }}>{err}</div>}
      {!draft && !err && <div style={{ fontSize: 12, color: '#5A7A8A' }}>Writing the email…</div>}
      {draft && (
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 12 }}><strong>To:</strong> {draft.to || (draft.contactUrl ? <>no email on the page; use <a href={draft.contactUrl} target="_blank" rel="noopener noreferrer">their contact page</a></> : 'no email found on the page; look for a contact link on it')}</div>
          <div style={{ fontSize: 12 }}><strong>Subject:</strong> {draft.subject}</div>
          <textarea readOnly value={draft.body} rows={9} style={{ width: '100%', fontSize: 12, padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontFamily: 'inherit' }} aria-label="The email" />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a className="abtn" href={draft.mailto} style={{ fontSize: 12, padding: '7px 12px', minHeight: 36, textDecoration: 'none' }}>Open in my email</a>
            <button type="button" className="abtn" style={btnQuiet} onClick={copy}>{copied ? 'Copied' : 'Copy the email'}</button>
            <button type="button" className="abtn" style={btnQuiet} onClick={onSent}>I sent it</button>
          </div>
        </div>
      )}
    </DetailsModal>
  );
}

const btnQuiet: React.CSSProperties = { fontSize: 12, padding: '6px 10px', minHeight: 32, background: '#fff', color: '#0B1C24', border: '1px solid rgba(45,156,219,0.45)' };
function Box({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, color: '#3A5563', background: '#F8FAFC', borderRadius: 8, padding: '10px 12px', marginBottom: 10 }}>{children}</div>;
}

export default SeoMentionFinder;
