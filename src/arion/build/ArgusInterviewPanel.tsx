/**
 * arion/build/ArgusInterviewPanel.tsx — ARGUS on the side of the website
 * setup (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06; Brandon: "asks
 * clarifying questions if needed in the 'ask ARGUS' chat bot preferably. Like
 * I'd just open that up on the side once we get to that point").
 *
 * The Ask ARGUS look (src/components/argus/AskArgusPanel.tsx: the ARGUS color
 * border, the dark header, white answer bubbles, dark owner bubbles, Send),
 * opened by step A's Next. One question at a time, quick picks, free text,
 * "Skip the rest and build with what you have", "Question n of about 6". Done
 * is "Here's what I learned" with Change something | Looks right. On a phone
 * it fills the screen. It never blocks the build: when the interview cannot be
 * reached it says so plainly and offers Continue without questions.
 *
 * Only what the wizard hands it: no calls of its own.
 */
import { useEffect, useRef, useState } from 'react';
import { Lock, MessageSquare, Send, X } from 'lucide-react';
import { productColor } from '../../config/productTheme';
import { type InterviewState, questionMeter, doneWords, upgradeRest, SHOP_PLAN_WORDS } from './buildInterview';

export interface ArgusInterviewPanelProps {
  state: InterviewState;
  busy: boolean;
  /** The interview call failed: said plainly, with Try again and Continue without questions. */
  failed: boolean;
  seeProHref: string;
  onAnswer: (text: string) => void;
  onSkip: () => void;
  onRetry: () => void;
  onContinueWithout: () => void;
  onChange: () => void;
  onLooksRight: () => void;
  onClose: () => void;
}

export function ArgusInterviewPanel(p: ArgusInterviewPanelProps) {
  const { state } = p;
  const [input, setInput] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const accent = productColor('argus');
  const asking = state.status === 'asking' && !!state.turn && !p.busy && !p.failed;
  const done = state.status === 'done' && !!state.summary && !p.busy;

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [state.messages.length, p.busy, p.failed, done]);

  const send = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || p.busy) return;
    setInput('');
    p.onAnswer(text);
  };

  const last = state.messages.length - 1;
  return (
    <div
      data-app-chrome
      data-testid="build-argus"
      role="dialog"
      aria-label="Ask ARGUS"
      className="fixed inset-0 z-[9000] flex flex-col overflow-hidden bg-white sm:inset-auto sm:bottom-5 sm:right-5 sm:top-5 sm:w-[400px] sm:rounded-xl sm:border-2 sm:shadow-2xl"
      style={{ borderColor: accent }}
    >
      <div className="flex items-start justify-between gap-2 bg-slate-900 px-4 py-3 text-white">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold"><MessageSquare className="h-4 w-4" />Ask ARGUS</div>
          <div className="text-[11px] text-white/70">A few questions so your website says the right things</div>
        </div>
        <button type="button" onClick={p.onClose} className="rounded p-1 hover:bg-white/10" aria-label="Close ARGUS"><X className="h-4 w-4" /></button>
      </div>

      {(state.status === 'asking' || (state.status === 'idle' && p.busy)) && !p.failed && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-[12px] text-slate-600" data-testid="build-argus-meter">
          <span>{questionMeter(state)}</span>
          <button type="button" className="font-semibold text-slate-800 underline disabled:opacity-50" disabled={p.busy} onClick={p.onSkip} data-testid="build-argus-skip">Skip the rest and build with what you have</button>
        </div>
      )}

      <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto bg-slate-50 px-3 py-3">
        {state.messages.map((m, i) => (
          m.from === 'owner' ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-line rounded-lg bg-slate-900 px-3 py-2 text-[13px] text-white" data-argus-owner>{m.text}</div>
            </div>
          ) : (
            <div key={i} className="flex justify-start">
              <div className="max-w-[92%] rounded-lg bg-white px-3 py-2 text-[13px] leading-snug text-slate-800 ring-1 ring-slate-200" data-argus-question>
                <span className="whitespace-pre-line">{m.text}</span>
                {i === last && asking && state.turn && state.turn.choices.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {state.turn.choices.map((c) => (
                      <button key={c} type="button" onClick={() => send(c)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100" data-argus-chip>{c}</button>
                    ))}
                  </div>
                )}
                {i === last && asking && state.turn?.upsell && (
                  <div className="mt-2 flex items-start gap-2 rounded-md bg-slate-100 px-2.5 py-2 text-[12px] text-slate-700" data-testid="build-argus-upsell">
                    <Lock className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden />
                    <span>
                      <strong>{SHOP_PLAN_WORDS}</strong>
                      {upgradeRest(state.turn.upsell.text) && <span className="block">{upgradeRest(state.turn.upsell.text)}</span>}
                      <a href={p.seeProHref} target="_blank" rel="noreferrer" className="font-semibold text-slate-900 underline" data-testid="build-argus-see-pro">See Pro</a>
                    </span>
                  </div>
                )}
              </div>
            </div>
          )
        ))}

        {p.busy && <p className="text-xs text-slate-500" role="status">{state.messages.length ? 'ARGUS is thinking...' : 'ARGUS is reading what you told us...'}</p>}

        {p.failed && !p.busy && (
          <div role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900 ring-1 ring-amber-200" data-testid="build-argus-failed">
            ARGUS could not ask its questions right now. Your website can still be built from what you typed.
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800" onClick={p.onRetry}>Try again</button>
              <button type="button" className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white" onClick={p.onContinueWithout} data-testid="build-argus-continue">Continue without questions</button>
            </div>
          </div>
        )}

        {done && state.summary && (
          <div className="rounded-lg bg-white px-3 py-3 text-[13px] text-slate-800 ring-1 ring-slate-200" data-testid="build-argus-learned">
            <p className="font-bold text-slate-900">Here's what I learned</p>
            {doneWords(state.reason) && <p className="mt-0.5 text-xs text-slate-500">{doneWords(state.reason)}</p>}
            {state.summary.lines.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{state.summary.lines.map((l) => <li key={l}>{l}</li>)}</ul>}
            {state.summary.services.length > 0 && (
              <>
                <p className="mt-3 text-xs font-semibold text-slate-700">Your services</p>
                <ul className="mt-1 space-y-1">{state.summary.services.map((s) => <li key={s.name}><strong>{s.name}</strong>{s.details ? `: ${s.details}` : ''}</li>)}</ul>
              </>
            )}
            {!state.summary.lines.length && !state.summary.services.length && <p className="mt-2 text-slate-600">Nothing more than your answers on the form. Your website is built from those.</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800" onClick={p.onChange} data-testid="build-argus-change">Change something</button>
              <button type="button" className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white" onClick={p.onLooksRight} data-testid="build-argus-looks-right">Looks right</button>
            </div>
          </div>
        )}
      </div>

      {asking && (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t border-slate-200 bg-white p-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            rows={2}
            placeholder={state.changing ? 'Say what to change...' : 'Type your answer...'}
            className="flex-1 resize-none rounded-md border border-slate-300 px-3 py-1.5 text-sm"
            aria-label="Your answer to ARGUS"
            data-testid="build-argus-input"
          />
          <button type="submit" disabled={p.busy || !input.trim()} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40" data-testid="build-argus-send">
            <Send className="h-3.5 w-3.5" />Send
          </button>
        </form>
      )}
    </div>
  );
}

export default ArgusInterviewPanel;
