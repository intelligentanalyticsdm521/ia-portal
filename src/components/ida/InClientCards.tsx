// InClientCards - the cards of "Your IDA, working in a client's business", Request 1 (approved by Brandon
// 17 Nov 2026; mockup walks\MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html sections 1 and 2). Every word
// comes from LUMEN (services/argus/doer/ownerApproval.js, crewTools.js); lib/idaInClient.ts reads it.
//
//   WorkingInStrip       the consultant's chat: "Your IDA · Brandon Sheriff" and "Working in Rolling In It. On
//                        your plan and your usage. What needs the owner goes to Nathan."
//   ReadbackCard         "Add a contractor to Rolling In It": Name, Type, Email, Phone, Works on, Crew app
//                        invite, W-9 (what IDA understood)
//   SentForApprovalCard  "Sent to Nathan for approval": what waits, Open Jim on the crew list, Take it back,
//                        and whose AI usage it was
//   OwnerAnswerCard      "Nathan approved" / "Nathan declined", said in the consultant's own chat
//   OwnerApprovalCard    the client owner's Needs you card: From your consultant, the rows, If you approve,
//                        Cost to you, Approve / Decline / Ask Brandon a question, "Approve, but don't invite
//                        Jim yet", and "Nothing happens until you answer."
// No button here sends anything itself: each calls the handler it is given.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Loader2 } from "lucide-react";
import { TONE, textOnColor } from "../../config/productTheme";
import {
  askConsultantHref, dayWords, ownerEyebrow, sentStatusWords, yourIdaLine,
  type LabelValue, type OwnerAnswerPart, type OwnerCard, type ReadbackPart, type SentForApprovalPart, type WorkingIn,
} from "../../lib/idaInClient";
import { IDA_ACCENT } from "./IdaParts";

const BTN = "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50";
const PLAIN = `${BTN} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
const GO = { background: IDA_ACCENT, borderColor: IDA_ACCENT, color: textOnColor(IDA_ACCENT) };
/** The amber edge of something that waits for the owner (Amber 700, the Needs you count's own color). */
const OWNER_EDGE = "#B45309";

/** The rows of a card: label on the left, value on the right; one column on a narrow chat. */
function Rows({ rows, firstBold = false }: { rows: LabelValue[]; firstBold?: boolean }) {
  return (
    <dl className="mt-1.5 grid grid-cols-[minmax(5.5rem,auto)_1fr] gap-x-3 gap-y-1 text-[12px]" data-ida-rows>
      {rows.map((r, i) => (
        <div key={`${r.label}:${i}`} className="contents">
          <dt className="text-slate-500">{r.label}</dt>
          <dd className={`min-w-0 break-words text-slate-900 ${firstBold && i === 0 ? "font-bold" : ""}`}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The strip at the top of a consultant's chat. */
export function WorkingInStrip({ working }: { working: WorkingIn }) {
  const lead = `Working in ${working.clientName}.`;
  const rest = working.line.startsWith(lead) ? working.line.slice(lead.length).trim() : null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950" role="status" data-ida-working-in data-tour="ida-working-in">
      <span className="block text-[11px] font-semibold text-amber-900" data-ida-your-ida>{yourIdaLine(working)}</span>
      {rest !== null ? <span><b>{lead}</b> {rest}</span> : <span>{working.line}</span>}
    </div>
  );
}

/** "Here is what I understood": what IDA read from the request. */
export function ReadbackCard({ part }: { part: ReadbackPart }) {
  const titleId = useId();
  return (
    <div role="group" aria-labelledby={titleId} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800" data-do-part="readback" data-tour="ida-readback">
      <h4 id={titleId} className="text-[13px] font-bold text-slate-900">{part.title}</h4>
      <Rows rows={part.rows} firstBold />
    </div>
  );
}

/** A line with the mockup's two bold phrases kept bold ("Waiting for approval", "No invite was sent."). */
function SentLine({ text }: { text: string }) {
  const marks = ["Waiting for approval", "No invite was sent."];
  const hit = marks.map((m) => ({ m, at: text.indexOf(m) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at)[0];
  if (!hit) return <>{text}</>;
  return <>{text.slice(0, hit.at)}<b>{hit.m}</b>{text.slice(hit.at + hit.m.length)}</>;
}

export interface SentForApprovalCardProps {
  part: SentForApprovalPart;
  /** What the card became (the chat's answered map, by action id): null while it still waits. */
  answered?: { choice: string; sending: boolean } | null;
  busy?: boolean;
  /** Take it back; without it the card is shown, not answerable. */
  onTakeBack?: (actionId: string) => void;
  onOpen?: (href: string) => void;
}

/** "Sent to Nathan for approval" (mockup section 1). */
export function SentForApprovalCard({ part, answered = null, busy = false, onTakeBack, onOpen }: SentForApprovalCardProps) {
  const titleId = useId();
  const settled = answered && !answered.sending ? sentStatusWords(answered.choice, part.ownerName) : null;
  return (
    <div role="group" aria-labelledby={titleId} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800" style={{ borderLeft: `4px solid ${OWNER_EDGE}` }} data-do-part="sent_for_approval" data-do-sent={part.actionId} data-tour="ida-sent-for-approval">
      <h4 id={titleId} className="text-[13px] font-bold text-slate-900">{part.title}</h4>
      {part.lines.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[12px]">
          {part.lines.map((l, i) => <li key={i}><SentLine text={l} /></li>)}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {part.links.map((l) => (
          <Link key={l.href + l.label} to={l.href} onClick={() => onOpen?.(l.href)} className={PLAIN} data-do-open>
            <ExternalLink className="h-3 w-3" aria-hidden />{l.label}
          </Link>
        ))}
        {part.takeBackLabel && onTakeBack && !settled && (
          <button type="button" disabled={busy || !!answered?.sending} onClick={() => onTakeBack(part.actionId)} className={PLAIN} data-do-take-back={part.actionId}>{part.takeBackLabel}</button>
        )}
      </div>
      {answered?.sending && <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-600" role="status"><Loader2 className="h-3 w-3 animate-spin" aria-hidden />Taking it back...</p>}
      {settled && <p className="mt-1.5 text-[12px] font-semibold text-slate-700" role="status" data-do-sent-status={answered!.choice}>{settled}</p>}
      {part.usageText && <p className="mt-1.5 text-[11px] text-slate-600" data-do-usage>{part.usageText}</p>}
    </div>
  );
}

/** The owner's answer, said in the consultant's chat (mockup section 1, "Nathan approved"). */
export function OwnerAnswerCard({ part, onOpen }: { part: OwnerAnswerPart; onOpen?: (href: string) => void }) {
  return (
    <div className={`rounded-lg px-3 py-2 text-[12px] ring-1 ${part.approved ? `${TONE.ok.box} ${TONE.ok.ring}` : `${TONE.warn.box} ${TONE.warn.ring}`}`} role="status" data-do-part="owner_answer" data-do-owner-answer={part.approved ? "approved" : "declined"} data-tour="ida-owner-answer">
      <b className="block text-[13px]">{part.title}</b>
      {part.text && <span className="block whitespace-pre-line break-words">{part.text}</span>}
      {part.links.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {part.links.map((l) => <Link key={l.href + l.label} to={l.href} onClick={() => onOpen?.(l.href)} className={PLAIN} data-do-open><ExternalLink className="h-3 w-3" aria-hidden />{l.label}</Link>)}
        </div>
      )}
    </div>
  );
}

export interface OwnerApprovalCardProps {
  title: string;
  card: OwnerCard;
  createdAt: string | null;
  busy?: boolean;
  /** Approve (allow_once), the second yes (approve_alt), Decline (no, with the owner's reason when they wrote one). */
  onAnswer: (choice: "allow_once" | "approve_alt" | "no", reason?: string) => void;
  /** What was said back after an answer, drawn by the list (kept outside the card). */
  children?: ReactNode;
}

/** The client owner's card in Needs you (mockup section 2). */
export function OwnerApprovalCard({ title, card, createdAt, busy = false, onAnswer, children }: OwnerApprovalCardProps) {
  const titleId = useId();
  const boxId = useId();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (declining) box.current?.focus(); }, [declining]);
  const ask = askConsultantHref(card, title);
  const rows: LabelValue[] = [
    ...card.rows,
    ...(card.ifApprove ? [{ label: "If you approve", value: card.ifApprove }] : []),
    ...(card.cost ? [{ label: "Cost to you", value: card.cost }] : []),
  ];
  const decline = () => { onAnswer("no", reason.trim() || undefined); setDeclining(false); };
  return (
    <div role="group" aria-labelledby={titleId} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800" style={{ borderLeft: `4px solid ${OWNER_EDGE}` }} data-ida-owner-card data-tour="ida-owner-card">
      <p className="text-[11px] text-slate-600" data-ida-owner-from>{(() => {
        const words = ownerEyebrow(card, dayWords(createdAt));
        const lead = "From your consultant";
        return <><b className="text-slate-800">{lead}</b>{words.slice(lead.length)}</>;
      })()}</p>
      <h4 id={titleId} className="mt-1 text-[13px] font-bold text-slate-900">{title}</h4>
      <Rows rows={rows} />
      <div className="mt-2 flex flex-wrap gap-1.5" aria-busy={busy || undefined}>
        <button type="button" disabled={busy} onClick={() => onAnswer("allow_once")} className={BTN} style={GO} data-ida-owner-choice="approve">{card.approveLabel}</button>
        <button type="button" disabled={busy} aria-expanded={declining} aria-controls={boxId} onClick={() => setDeclining((d) => !d)} className={PLAIN} data-ida-owner-choice="decline">Decline</button>
        {ask && <a href={ask} className={PLAIN} data-ida-owner-choice="ask">{card.askLabel}</a>}
      </div>
      {card.altLabel && (
        <p className="mt-1.5 text-[12px]">
          <button type="button" disabled={busy} onClick={() => onAnswer("approve_alt")} className="font-semibold underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50" style={{ color: IDA_ACCENT }} data-ida-owner-choice="approve_alt">{card.altLabel}</button>
        </p>
      )}
      {declining && (
        <form id={boxId} className="mt-2" onSubmit={(e) => { e.preventDefault(); decline(); }} data-ida-owner-decline-box>
          <label className="block text-[11px] font-semibold text-slate-700" htmlFor={`${boxId}-t`}>Tell {card.fromName ? card.fromName.split(/\s+/)[0] : "your consultant"} why (optional)</label>
          <textarea
            id={`${boxId}-t`} ref={box} rows={2} value={reason} maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setDeclining(false); } }}
            className="mt-1 w-full resize-none rounded-md border border-slate-300 px-2 py-1 text-[12px]"
          />
          <div className="mt-1 flex gap-1.5">
            <button type="submit" disabled={busy} className={PLAIN} data-ida-owner-decline-send>Decline it</button>
            <button type="button" onClick={() => setDeclining(false)} className={PLAIN}>Cancel</button>
          </div>
        </form>
      )}
      {busy && <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-600" role="status"><Loader2 className="h-3 w-3 animate-spin" aria-hidden />Sending your answer...</p>}
      <p className="mt-2 text-[11px] text-slate-600" data-ida-owner-foot>{card.foot}</p>
      {children}
    </div>
  );
}
