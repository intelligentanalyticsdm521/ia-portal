// AskArgusDraft - two small pieces of ARGUS -> ARGUS AI (agents phase C
// round 2), kept apart from the page so a test can draw them.
//
//   DraftAnswer   a work answer (D-CHAT-NO-WORK): the role's draft in the
//                 answer card, the ONE action button with the product's own
//                 door as its words ("Save to Social Content"), and the link to
//                 where the product keeps it. The yes goes through the page's
//                 existing Post it? path (lib/askArgus.ts actionCall); after it
//                 the card says what the product did, in the product's words
//                 (actionDoneWords) with the links it sent, and the button is
//                 gone. The work never lives in the chat.
//                 With `preview` (a draft with the product's id and a role that
//                 has a builder) the words are drawn as they will look instead.
//   ProjectOffer  the one line under the box: "Save this chat as a project?"
//                 with Yes / Not now (lib/askArgus.ts offersProject).
//   AnswerText    an answer's words, readable when they are long: a numbered or
//                 bulleted line ("My questions for you:" then "1. ...") keeps
//                 its number in a column and wraps under its own words.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { TONE } from "../../config/productTheme";
import { PROJECT_OFFER_WORDS, type ActionState, type Draft, type ProposedAction, type WorkLink } from "../../lib/askArgus";

export const DECLINED_WORDS = "You said no, so nothing was posted or sent.";
export const FAILED_WORDS = "That didn't go through. Nothing was posted or sent.";

/** A numbered or bulleted line: "1. ", "2) ", "- ", "* ", or a bullet dot. */
const LIST_LINE = /^\s*(\d{1,3}[.)]|[-*•])\s+(.*)$/;

export function AnswerText({ text, className = "" }: { text: string; className?: string }) {
  const lines = text.split("\n");
  // Plain words keep the chat's plain look; only a list is laid out line by line.
  if (!lines.some((l) => LIST_LINE.test(l))) return <span className={`whitespace-pre-line break-words ${className}`}>{text}</span>;
  return (
    <span className={`block break-words ${className}`} data-answer-list>
      {lines.map((l, i) => {
        const item = LIST_LINE.exec(l);
        if (!l.trim()) return <span key={i} className="block h-2" />;
        return item ? (
          <span key={i} className="mt-0.5 flex gap-1.5">
            <span className="w-5 flex-shrink-0 text-right">{item[1]}</span>
            <span className="min-w-0 flex-1">{item[2]}</span>
          </span>
        ) : <span key={i} className="block">{l}</span>;
      })}
    </span>
  );
}

function WhereLink({ where }: { where: WorkLink }) {
  return where.to.startsWith("/")
    ? <Link to={where.to} className="font-semibold underline">{where.label}</Link>
    : <a href={where.to} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{where.label}</a>;
}

export function DraftAnswer({ draft, action, waitsAt = null, onConfirm, onDecline, preview = null }: {
  draft: Draft;
  action: ProposedAction & { state: ActionState; result?: string | null; resultLinks?: WorkLink[] };
  /** Where the draft waits when the owner says Not now (the answer's Needs you link); the card then points there, not at the door. */
  waitsAt?: WorkLink | null;
  onConfirm: () => void;
  onDecline: () => void;
  /** The draft drawn as it will look, with "Open in the builder" (ChatDraftPreview); the page passes it so this card stays drawable in a test. */
  preview?: ReactNode;
}) {
  const a = action;
  // After the yes: the links the product's answer sent, less the one already under "Where it's kept".
  const doneLinks = a.state === "done" ? (a.resultLinks || []).filter((l) => l.to !== draft.where?.to) : [];
  // After Not now the draft is not where the door would have put it: it waits in Needs you.
  const declinedTo = a.state === "declined" ? waitsAt : null;
  return (
    <div className="mt-2 space-y-2" data-chat-work-answer>
      <div className="rounded border border-slate-200 bg-slate-50 p-2" data-chat-draft>
        {draft.title && <p className="text-xs font-semibold text-slate-900">{draft.title}</p>}
        {preview || <p className="text-[13px] text-slate-800"><AnswerText text={draft.text} /></p>}
      </div>
      <div className={`rounded border p-2 text-xs ${a.state === "asking" ? `${TONE.warn.border} ${TONE.warn.box}` : "border-slate-200 bg-slate-50"}`} data-post-it={a.state}>
        {a.state === "asking" && (
          <>
            <p>{a.words}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onConfirm} className="rounded bg-slate-900 px-2.5 py-1 font-semibold text-white" data-draft-action>{a.label}</button>
              <button type="button" onClick={onDecline} className="font-semibold text-slate-700 underline">Not now</button>
            </div>
          </>
        )}
        {a.state === "sending" && <p>Working on it...</p>}
        {a.state === "done" && <p className={TONE.ok.text} data-draft-done>{a.result || `Done: ${a.words}`}</p>}
        {doneLinks.length > 0 && (
          <ul className="mt-1.5 space-y-0.5" data-draft-done-links>
            {doneLinks.map((l) => <li key={l.to}><WhereLink where={l} /></li>)}
          </ul>
        )}
        {a.state === "declined" && <p className="text-slate-600">{DECLINED_WORDS}</p>}
        {a.state === "failed" && <p className={TONE.bad.text}>{a.result || FAILED_WORDS}</p>}
        {declinedTo ? (
          <p className="mt-1.5 text-slate-600" data-draft-where>
            It waits in <WhereLink where={declinedTo} />
          </p>
        ) : draft.where && (
          <p className="mt-1.5 text-slate-600" data-draft-where>
            Where it&rsquo;s kept: <WhereLink where={draft.where} />
          </p>
        )}
      </div>
    </div>
  );
}

export function ProjectOffer({ onYes, onNotNow }: { onYes: () => void; onNotNow: () => void }) {
  return (
    <p className="flex flex-wrap items-center gap-2 px-3 pb-3 text-xs text-slate-700" data-project-offer>
      <span>{PROJECT_OFFER_WORDS}</span>
      <button type="button" onClick={onYes} className="rounded bg-slate-900 px-2 py-0.5 font-semibold text-white" data-project-offer-yes>Yes</button>
      <button type="button" onClick={onNotNow} className="font-semibold text-slate-700 underline" data-project-offer-no>Not now</button>
    </p>
  );
}
