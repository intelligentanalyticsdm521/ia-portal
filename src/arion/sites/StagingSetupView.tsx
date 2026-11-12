/**
 * arion/sites/StagingSetupView.tsx - what Website > Staging shows while Create
 * staging runs and after it (12 Nov 2026): each step with its progress and
 * plain words (stagingSetup.ts), Retry when one did not work, and the staging
 * address with Preview and Copy link for the client.
 */
import { useState } from 'react';
import type { SetupStep, SetupStepStatus } from './stagingSetup';

const MARK: Record<SetupStepStatus, { sign: string; color: string; words: string }> = {
  done: { sign: '✓', color: '#15803D', words: 'Done' },
  working: { sign: '…', color: '#0F6CBD', words: 'Working on it' },
  waiting: { sign: '○', color: '#94A3B8', words: 'Waiting' },
  failed: { sign: '!', color: '#B91C1C', words: 'Did not work' },
  not_started: { sign: '○', color: '#94A3B8', words: 'Not started' },
};

export function StagingSteps({ steps }: { steps: SetupStep[] }) {
  return (
    <ol data-testid="staging-steps" data-tour="staging-steps" style={{ listStyle: 'none', padding: 0, margin: '8px 0 12px', display: 'grid', gap: 6 }}>
      {steps.map((s) => {
        const m = MARK[s.status];
        return (
          <li key={s.key} data-testid={`staging-step-${s.key}`} data-status={s.status} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13.5 }}>
            <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 10, border: `2px solid ${m.color}`, color: m.color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, flex: '0 0 auto' }}>{m.sign}</span>
            <span style={{ flex: 1 }}>
              <strong>{s.label}</strong> <span style={{ color: m.color }}>{m.words}</span>
              {s.text ? <div style={{ color: s.status === 'failed' ? '#B91C1C' : 'var(--text-muted, #5A7A8A)', marginTop: 2 }}>{s.text}</div> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Copy a link: the clipboard when the browser allows it, else a hidden text box. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* the fallback below */ }
  try {
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  } catch { return false; }
}

/** The staging address, with Preview (a new tab) and Copy link (for the client). */
export function StagingAddress({ address, url, httpsPending = false }: { address: string | null; url: string; httpsPending?: boolean }) {
  const [copied, setCopied] = useState<null | 'yes' | 'no'>(null);
  const copy = async () => { setCopied((await copyText(url)) ? 'yes' : 'no'); };
  return (
    <div data-testid="staging-address" data-tour="staging-address" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: 8, padding: '8px 12px', margin: '0 0 12px', fontSize: 13.5 }}>
      <span style={{ flex: 1, minWidth: 200 }}>
        <span style={{ color: 'var(--text-muted, #5A7A8A)' }}>Staging address</span>{' '}
        <strong data-testid="staging-address-text">{address || url}</strong>
        <div style={{ fontSize: 12, color: 'var(--text-muted, #5A7A8A)' }}>
          Anyone with the link can see it; search engines are told not to list it.{httpsPending ? ' HTTPS is not on yet, so a browser may warn until it is.' : ''}
        </div>
      </span>
      <a className="abtn abtn-sky" data-testid="staging-preview" href={url} target="_blank" rel="noreferrer">Preview</a>
      <button type="button" className="abtn" data-testid="staging-copy-link" onClick={copy}>{copied === 'yes' ? 'Link copied' : 'Copy link'}</button>
      {copied === 'no' && <span role="alert" style={{ fontSize: 12, color: '#B91C1C', width: '100%' }}>The link could not be copied here. Select it above and copy it: {url}</span>}
    </div>
  );
}
