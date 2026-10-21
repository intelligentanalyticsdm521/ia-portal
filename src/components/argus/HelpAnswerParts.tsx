// HelpAnswerParts - the free answer's buttons, drawn the same in Ask ARGUS
// (the chat bubble, AskArgusPanel) and in ARGUS AI (AskArgusPage):
// a page card with its path, Open (goes there) and Show me (starts that
// page's tour on the screen), the journey step's Show me / Walk me through
// it, the questions to ask next, the walkthroughs when nothing matched, a
// link, a tour, the team, and the "No AI usage was used" note.
import { Link } from "react-router-dom";
import { ExternalLink, MousePointerClick, Play } from "lucide-react";
import { ALL_JOURNEYS } from "../../journeys";
import { launchJourneyStep, type HelpMode } from "../walkthroughs/walkthroughLaunchBus";
import { TONE } from "../../config/productTheme";
import type { ChatMessage } from "../../lib/askArgus";

/** The walkthroughs offered when no page matched: each product's tour from its first page, and every tutorial. */
export const WALKTHROUGHS = ALL_JOURNEYS.filter((j) => j.steps.length > 0 && ["spark", "argus", "oliver", "arion", "stella"].includes(j.product))
  .map((j) => ({ stepId: j.steps[0].id, label: `${j.productLabel} tour` }));

export function HelpAnswerParts({ m, onAsk, onTour, onTicket, onShowMe = launchJourneyStep, onOpen }: {
  m: ChatMessage;
  onAsk?: (text: string) => void;
  onTour: (id: string) => void;
  onTicket: () => void;
  /** Starts a page's tour (the bubble steps out of the way first). */
  onShowMe?: (stepId: string, mode: HelpMode) => void;
  /** Called when an Open link is followed. */
  onOpen?: (to: string) => void;
}) {
  return (
    <>
      {m.help && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onShowMe(m.help!.stepId, "explain")} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white"><Play className="h-3 w-3" /> Show me</button>
          {m.help.hasDoIt && (
            <button type="button" onClick={() => onShowMe(m.help!.stepId, "doIt")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"><MousePointerClick className="h-3 w-3" /> Walk me through it</button>
          )}
        </div>
      )}
      {m.alsoTry && m.alsoTry.length > 0 && (
        <div className="mt-2 border-t border-slate-100 pt-1.5 text-[11px]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Or did you mean</div>
          {m.alsoTry.map((alt) => (
            <button key={alt.stepId} type="button" onClick={() => onShowMe(alt.stepId, "explain")} className="block text-left text-slate-600 hover:underline">
              {alt.label} <span className="text-slate-400">· {alt.productLabel}</span>
            </button>
          ))}
        </div>
      )}
      {m.pages && m.pages.length > 0 && (
        <div className="mt-2 space-y-1.5" data-help-pages>
          {m.pages.map((pg) => (
            <div key={`${pg.id}-${pg.route}`} className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs" data-help-page={pg.id}>
              {pg.path && !m.text.includes(pg.path) && <div className="text-[11px] text-slate-600" data-help-path>{pg.path}</div>}
              {pg.needs && <div className={`mt-0.5 text-[11px] ${TONE.warn.text}`} data-help-needs>Not in your plan yet: it comes with {pg.needs}.</div>}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Link to={pg.route} onClick={() => onOpen?.(pg.route)} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white" data-help-open><ExternalLink className="h-3 w-3" /> {pg.name.startsWith("Open ") ? pg.name : `Open ${pg.name}`}</Link>
                {pg.stepId && (
                  <button type="button" onClick={() => onShowMe(pg.stepId!, "explain")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700" data-help-show-me><Play className="h-3 w-3" /> Show me</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {m.suggestions && m.suggestions.length > 0 && onAsk && (
        <div className="mt-2 flex flex-wrap gap-1.5" data-help-suggestions>
          {m.suggestions.map((q) => (
            <button key={q} type="button" onClick={() => onAsk(q)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">{q}</button>
          ))}
        </div>
      )}
      {m.walkthroughs && (
        <div className="mt-2 border-t border-slate-100 pt-1.5 text-[11px]" data-help-walkthroughs>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Walkthroughs</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {WALKTHROUGHS.map((w) => (
              <button key={w.stepId} type="button" onClick={() => onShowMe(w.stepId, "explain")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-700"><Play className="h-3 w-3" />{w.label}</button>
            ))}
            <Link to="/app/settings/tutorials" onClick={() => onOpen?.("/app/settings/tutorials")} className="inline-flex items-center gap-1 px-1 py-0.5 font-semibold underline">All tutorials</Link>
          </div>
        </div>
      )}
      {m.cta && <div className="mt-2"><Link to={m.cta.to} onClick={() => onOpen?.(m.cta!.to)} className="inline-flex items-center gap-1 text-xs font-semibold underline" data-help-cta><ExternalLink className="h-3 w-3" />{m.cta.label}</Link></div>}
      {m.tourId && <div className="mt-2"><button type="button" onClick={() => onTour(m.tourId!)} className="inline-flex items-center gap-1 text-xs font-semibold underline"><Play className="h-3 w-3" />Start the tour</button></div>}
      {m.ticket && <div className="mt-2"><button type="button" onClick={onTicket} className="text-xs font-semibold underline" data-help-ask-team>{m.walkthroughs ? "Ask the team" : "Open the ticket form"}</button></div>}
      {m.note && <p className="mt-1.5 text-[11px] text-slate-500" data-chat-note>{m.note}</p>}
    </>
  );
}
