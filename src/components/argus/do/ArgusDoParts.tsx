// ArgusDoParts - one IDA turn drawn as the approved mockups draw it (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06, mockup https://claude.ai/artifact/RaDF1hEfeqYytbJ1P4JXpH
// tabs 1 to 5), the same in the Ask ARGUS bubble, on ARGUS AI and on Home's
// daily summary:
//
//   text         the answer's words, plain text as LUMEN sends it (numbered or bulleted lines laid out)
//   link         "Open the forecast in Insights": opens the Portal page; the bubble stays open
//   sources      "Looked at: Insights > Sales forecast, ... Show work" (Ask IDA v2, 16 Nov 2026, question 4:
//                the "From: ..." line became this line; Show work opens each thing read, with Open)
//   suggestions  a card each: Do it and Show me first, or Turn it on (each sends the item's ask)
//   permission   the card: title, bullets, See it links, the usage and undo words, then
//                Allow once | Always allow ... | Change something (opens a box) | No
//   steps        done, working, failed
//   done         Done. + the summary, Open it, Undo (until ...)
//   refused      a Never rule, no AI usage left, the cap: said plainly
//   card         a playbook's card (the proposal job, ARGUS runs the business 9 Nov 2026):
//                drawn by ArgusDoCards.tsx; its answer goes through onCard
//
// Ask IDA (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html, 11 Nov 2026): the turn
// sits beside IDA's orb; its top says where IDA routed it ("IDA asked OLIVER" for a look-up,
// "IDA sent this to" with a card per product, in the product's color, with its status:
// lib/idaRouting.ts routesOfTurn); a permission card under a route card keeps its title for
// screen readers only (the route card already says it); Allow once is the action color.
//
// No button here sends anything itself: each calls its handler (components/argus/do/ArgusDoChat.tsx
// hands the shared store's calls in), so a test can press every one.
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, Check, ExternalLink, Loader2, Undo2, X } from "lucide-react";
import { TONE, textOnColor } from "../../../config/productTheme";
import {
  answeredWords, permissionButtons, showMeFirstAsk, undoLabel,
  type CardAnswer, type DoLink, type Part, type PermissionChoice, type PermissionRequest,
} from "../../../lib/argusDo";
import type { Answered, DoState } from "../../../lib/argusDoStore";
import { PlaybookCardView } from "./ArgusDoCards";
import { IDA_ACCENT, IdaOrb, RouteBlock } from "../../ida/IdaParts";
import { ShowWork } from "../../ida/IdaWork";
import { routesOfTurn } from "../../../lib/idaRouting";
import { lookedAtOfParts } from "../../../lib/idaWork";
import type { WebsiteChangeView } from "../../../lib/idaWebsiteChanges";
import { WebsiteChangeCard } from "./WebsiteChangeCard";

const BTN = "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50";
const PLAIN = `${BTN} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
/** Allow once: the action color, IDA Ultraviolet on every address (11 Nov 2026). */
const OK_STYLE = { background: IDA_ACCENT, borderColor: IDA_ACCENT, color: textOnColor(IDA_ACCENT) };

function GoButton({ children, onClick, disabled, ...rest }: { children: React.ReactNode; onClick: () => void; disabled?: boolean } & Record<`data-${string}`, string | boolean | undefined>) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={BTN} style={OK_STYLE} {...rest}>
      {children}
    </button>
  );
}

/** Plain words (LUMEN sends plain text, never markdown), with numbered or bulleted lines laid out. */
export function DoText({ text }: { text: string }) {
  const lines = text.split("\n");
  const LIST = /^\s*(\d{1,3}[.)]|[-*•])\s+(.*)$/;
  if (!lines.some((l) => LIST.test(l))) return <span className="whitespace-pre-line break-words">{text}</span>;
  return (
    <span className="block break-words">
      {lines.map((l, i) => {
        const m = LIST.exec(l);
        if (!l.trim()) return <span key={i} className="block h-2" />;
        return m
          ? <span key={i} className="mt-0.5 flex gap-1.5"><span className="w-5 flex-shrink-0 text-right">{m[1]}</span><span className="min-w-0 flex-1">{m[2]}</span></span>
          : <span key={i} className="block">{l}</span>;
      })}
    </span>
  );
}

function PortalLink({ link, onOpen, className }: { link: DoLink; onOpen?: (href: string) => void; className?: string }) {
  return (
    <Link to={link.href} onClick={() => onOpen?.(link.href)} className={className || "font-semibold text-sky-700 underline"}>
      {link.label}
    </Link>
  );
}

export interface PermissionCardProps {
  request: PermissionRequest;
  answered?: Answered | null;
  busy?: boolean;
  onChoose: (requestId: string, choice: PermissionChoice, change?: string) => void;
  onOpen?: (href: string) => void;
  /** false: a route card above already says what it is (the title stays for screen readers). */
  titled?: boolean;
}

/** The permission card (mockup tabs 3 and 4). Change something opens a box; its Send sends the change. */
export function PermissionCard({ request, answered = null, busy = false, onChoose, onOpen, titled = true }: PermissionCardProps) {
  const titleId = useId();
  const boxId = useId();
  const [changing, setChanging] = useState(false);
  const [change, setChange] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (changing) box.current?.focus(); }, [changing]);
  const done = !!answered && !answered.sending;
  const sendChange = () => {
    const words = change.trim();
    if (!words) return;
    onChoose(request.id, "no", words);
    setChanging(false);
    setChange("");
  };
  return (
    <div
      role="group"
      aria-labelledby={titleId}
      data-do-permission={request.id}
      data-tour="argus-do-permission"
      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800"
    >
      <h4 id={titleId} className={titled ? "text-[13px] font-bold text-slate-900" : "sr-only"}>{request.title}</h4>
      {request.bullets.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[12px]">
          {request.bullets.map((b, i) => <li key={i}><DoText text={b} /></li>)}
        </ul>
      )}
      {request.previews.length > 0 && (
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px]" data-do-previews>
          {request.previews.map((p) => <PortalLink key={p.href + p.label} link={p} onOpen={onOpen} />)}
        </p>
      )}
      {(request.askedBy || request.usageText || request.undoText) && (
        <p className="mt-1.5 text-[11px] text-slate-600" data-do-usage>{[request.askedBy, request.usageText, request.undoText].filter(Boolean).join(" ")}</p>
      )}
      {done ? (
        <p className={`mt-2 text-[12px] font-semibold ${answered!.choice === "no" && !answered!.change ? "text-slate-700" : TONE.ok.text}`} role="status" data-do-answered={answered!.expired ? "expired" : answered!.change ? "change" : answered!.choice}>
          {answeredWords(answered!.choice, answered!.change, request.alwaysLabel, !!answered!.expired)}
        </p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-1.5" aria-busy={busy || undefined}>
            {permissionButtons(request).map((b) => {
              const disabled = busy || !!answered?.sending;
              if (b.key === "allow_once") return <button key={b.key} type="button" disabled={disabled} onClick={() => onChoose(request.id, "allow_once")} className={BTN} style={OK_STYLE} data-do-choice="allow_once">{b.label}</button>;
              if (b.key === "change") return <button key={b.key} type="button" disabled={disabled} aria-expanded={changing} aria-controls={boxId} onClick={() => setChanging((c) => !c)} className={PLAIN} data-do-choice="change">{b.label}</button>;
              return <button key={b.key} type="button" disabled={disabled} onClick={() => onChoose(request.id, b.key as PermissionChoice)} className={PLAIN} data-do-choice={b.key}>{b.label}</button>;
            })}
          </div>
          {answered?.sending && <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-600" role="status"><Loader2 className="h-3 w-3 animate-spin" aria-hidden />Sending your answer...</p>}
          {changing && (
            <form id={boxId} className="mt-2" onSubmit={(e) => { e.preventDefault(); sendChange(); }} data-do-change-box>
              <label className="block text-[11px] font-semibold text-slate-700" htmlFor={`${boxId}-t`}>What should IDA change?</label>
              <textarea
                id={`${boxId}-t`}
                ref={box}
                rows={2}
                value={change}
                onChange={(e) => setChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChange(); }
                  if (e.key === "Escape") { e.preventDefault(); setChanging(false); }
                }}
                className="mt-1 w-full resize-none rounded-md border border-slate-300 px-2 py-1 text-[12px]"
                placeholder="For example: send it Wednesday instead"
              />
              <div className="mt-1 flex gap-1.5">
                <GoButton onClick={sendChange} disabled={busy || !change.trim()} data-do-change-send>Send the change</GoButton>
                <button type="button" onClick={() => setChanging(false)} className={PLAIN}>Cancel</button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}

export interface DoneCardProps {
  part: Extract<Part, { type: "done" }>;
  undone?: { sending: boolean; words: string | null } | null;
  onUndo: (actionId: string) => void;
  onOpen?: (href: string) => void;
}

/** Done, with Open it and Undo (mockup tab 5). */
export function DoneCard({ part, undone = null, onUndo, onOpen }: DoneCardProps) {
  return (
    <div className={`rounded-lg px-3 py-2 text-[12px] ring-1 ${part.ok === false ? `${TONE.warn.box} ${TONE.warn.ring}` : `${TONE.ok.box} ${TONE.ok.ring}`}`} data-do-done={part.ok === false ? "failed" : "ok"} data-tour="argus-do-done" role="status">
      <b>{part.ok === false ? "Not done." : "Done."}</b> <DoText text={part.summary} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {part.links.map((l) => (
          <Link key={l.href + l.label} to={l.href} onClick={() => onOpen?.(l.href)} className={PLAIN} data-do-open>
            <ExternalLink className="h-3 w-3" aria-hidden />{l.label || "Open it"}
          </Link>
        ))}
        {part.undo && !undone?.words && (
          <button type="button" onClick={() => onUndo(part.undo!.actionId)} disabled={!!undone?.sending} className={PLAIN} data-do-undo={part.undo.actionId}>
            <Undo2 className="h-3 w-3" aria-hidden />{undoLabel(part.undo.until, part.undo.untilText ?? null)}
          </button>
        )}
      </div>
      {undone?.sending && <p className="mt-1 text-[11px]" role="status">Undoing...</p>}
      {undone?.words && <p className="mt-1 text-[11px] font-semibold" data-do-undone>{undone.words}</p>}
    </div>
  );
}

export interface ArgusDoPartsProps {
  parts: Part[];
  answered: Record<string, Answered>;
  undone: Record<string, { sending: boolean; words: string | null }>;
  busy: boolean;
  onAsk: (text: string) => void;
  onChoose: (requestId: string, choice: PermissionChoice, change?: string) => void;
  onUndo: (actionId: string) => void;
  onOpen?: (href: string) => void;
  /** The playbook cards answered (by card id) and the answer handler; without onCard a card is shown, not answerable. */
  cards?: DoState["cards"];
  onCard?: (cardId: string, answer: CardAnswer, words: string) => void;
  /** The panel's Show work adds the chat's IDA Advanced use so far (percent of the month; null: not known). */
  chatShare?: number | null;
  /** The panel's Show work: "See it all in the full chat". */
  onSeeAll?: (() => void) | null;
  /** The phone: Show work opens its own screen. */
  onShowWork?: (() => void) | null;
  /** Preview the page on a website change card (PLAN_IDA_WORK 7.6). */
  loadPreview?: (proposalId: string) => Promise<WebsiteChangeView | null>;
}

/** One IDA turn, part by part, beside IDA's orb, with where IDA routed it on top. */
export function ArgusDoParts({ parts, answered, undone, busy, onAsk, onChoose, onUndo, onOpen, cards = {}, onCard, chatShare, onSeeAll, onShowWork, loadPreview }: ArgusDoPartsProps) {
  const hops = routesOfTurn(parts, answered, cards);
  const routed = new Set(hops.filter((h) => !h.lookup).map((h) => h.what));
  // The text, links, sources and suggestions sit in ARGUS's bubble; the cards stand on their own (as the mockup draws them).
  const groups: Array<{ card: boolean; parts: Array<{ p: Part; i: number }> }> = [];
  parts.forEach((p, i) => {
    const card = p.type === "permission" || p.type === "done" || p.type === "steps" || p.type === "refused" || p.type === "card";
    const last = groups[groups.length - 1];
    if (!card && last && !last.card) last.parts.push({ p, i });
    else groups.push({ card, parts: [{ p, i }] });
  });
  return (
    <div className="flex items-start gap-2" data-do-turn>
      <span className="pt-1"><IdaOrb /></span>
      <div className="min-w-0 flex-1 space-y-2">
        {hops.length > 0 && <RouteBlock hops={hops} onOpen={onOpen} />}
        {groups.map((g, gi) => g.card ? (
          <div key={gi} className="space-y-2">{g.parts.map(({ p, i }) => <CardPart key={i} p={p} answered={answered} undone={undone} busy={busy} onChoose={onChoose} onUndo={onUndo} onOpen={onOpen} cards={cards} onCard={onCard} routed={routed} loadPreview={loadPreview} />)}</div>
        ) : (
          <div key={gi} className="rounded-[14px_14px_14px_4px] border border-slate-200 bg-white px-3 py-2 text-[13px] leading-snug text-slate-800" data-chat-answer>
            <span className="sr-only">IDA: </span>
            {g.parts.map(({ p, i }) => <BubblePart key={i} p={p} busy={busy} onAsk={onAsk} onOpen={onOpen} chatShare={chatShare} onSeeAll={onSeeAll} onShowWork={onShowWork} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function BubblePart({ p, busy, onAsk, onOpen, chatShare, onSeeAll, onShowWork }: { p: Part; busy: boolean; onAsk: (text: string) => void; onOpen?: (href: string) => void; chatShare?: number | null; onSeeAll?: (() => void) | null; onShowWork?: (() => void) | null }) {
  switch (p.type) {
    case "text":
      return <div className="mt-0.5" data-do-part="text"><DoText text={p.text} /></div>;
    case "link":
      return (
        <div className="mt-1.5" data-do-part="link">
          <Link to={p.href} onClick={() => onOpen?.(p.href)} className="inline-flex items-center gap-1 font-semibold text-sky-700 underline">
            {p.label}<ArrowRight className="h-3 w-3" aria-hidden />
          </Link>
        </div>
      );
    case "sources":
      return <div data-do-part="sources"><ShowWork items={lookedAtOfParts([p])} chatShare={chatShare} onSeeAll={onSeeAll} onShow={onShowWork} /></div>;
    case "suggestions":
      return (
        <div className="mt-1 space-y-1.5" data-do-part="suggestions">
          {p.items.map((s) => (
            <div key={s.id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2" data-do-suggestion={s.id}>
              <b className="block text-slate-900">{s.title}</b>
              {s.why && <span className="text-[12px] text-slate-700">{s.why}</span>}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {s.kind === "turn_on" ? (
                  <GoButton onClick={() => onAsk(s.ask)} disabled={busy} data-do-suggest="turn_on">Turn it on</GoButton>
                ) : (
                  <>
                    <GoButton onClick={() => onAsk(s.ask)} disabled={busy} data-do-suggest="do">Do it</GoButton>
                    <button type="button" onClick={() => onAsk(showMeFirstAsk(s.ask))} disabled={busy} className={PLAIN} data-do-suggest="show">Show me first</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    default:
      return null;
  }
}

function CardPart({ p, answered, undone, busy, onChoose, onUndo, onOpen, cards, onCard, routed, loadPreview }: {
  p: Part;
  answered: Record<string, Answered>;
  undone: Record<string, { sending: boolean; words: string | null }>;
  busy: boolean;
  onChoose: (requestId: string, choice: PermissionChoice, change?: string) => void;
  onUndo: (actionId: string) => void;
  onOpen?: (href: string) => void;
  cards: DoState["cards"];
  onCard?: (cardId: string, answer: CardAnswer, words: string) => void;
  /** Titles a route card above already says. */
  routed: ReadonlySet<string>;
  loadPreview?: (proposalId: string) => Promise<WebsiteChangeView | null>;
}) {
  switch (p.type) {
    case "card":
      return (
        <PlaybookCardView
          card={p.card}
          answered={cards[p.card.id.toLowerCase()] || (onCard ? null : { words: "", sending: false })}
          busy={busy}
          onAnswer={(id, a, words) => onCard?.(id, a, words)}
          onOpen={onOpen}
        />
      );
    case "permission":
      // 7.6: a website change is the mockup's change card (the change, Approve, Preview the page, Change it, No).
      if (p.request.website) return <WebsiteChangeCard request={p.request as typeof p.request & { website: NonNullable<typeof p.request.website> }} answered={answered[p.request.id] || null} busy={busy} onChoose={onChoose} loadPreview={loadPreview} />;
      return <PermissionCard request={p.request} answered={answered[p.request.id] || null} busy={busy} onChoose={onChoose} onOpen={onOpen} titled={!routed.has(p.request.title)} />;
    case "steps":
      return (
        <ul className="space-y-0.5 text-[12px] text-slate-700" data-do-part="steps" aria-label="What IDA did">
          {p.items.map((s, i) => (
            <li key={i} className="flex items-start gap-1.5" data-do-step={s.state}>
              {s.state === "done" && <Check className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${TONE.ok.icon}`} aria-label="Done" />}
              {s.state === "working" && <Loader2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 animate-spin text-slate-500" aria-label="Working" />}
              {s.state === "failed" && <X className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${TONE.bad.text}`} aria-label="Didn't work" />}
              <span className={s.state === "failed" ? TONE.bad.text : undefined}>{s.label}</span>
            </li>
          ))}
        </ul>
      );
    case "done":
      return <DoneCard part={p} undone={p.undo ? undone[p.undo.actionId] || null : null} onUndo={onUndo} onOpen={onOpen} />;
    case "refused":
      return (
        <p className={`rounded-lg px-3 py-2 text-[12px] ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-do-part="refused">
          <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden />{p.text}
        </p>
      );
    default:
      return null;
  }
}
