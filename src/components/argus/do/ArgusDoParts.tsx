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
  answeredWords, permissionButtons, showMeFirstAsk, shownBullets, splitGroups, undoLabel, CARD_LINES_SHOWN, PICK_DAYS, PICK_TIMES,
  type CardAnswer, type DoLink, type Part, type PermissionChoice, type PermissionRequest, type SchedulePicked,
} from "../../../lib/argusDo";
import type { Answered, DoState } from "../../../lib/argusDoStore";
import { PlaybookCardView } from "./ArgusDoCards";
import { IDA_ACCENT, IdaOrb, RouteBlock } from "../../ida/IdaParts";
import { ShowWork } from "../../ida/IdaWork";
import { routesOfTurn } from "../../../lib/idaRouting";
import { lookedAtOfParts } from "../../../lib/idaWork";
import type { WebsiteChangeView } from "../../../lib/idaWebsiteChanges";
import { WebsiteChangeCard } from "./WebsiteChangeCard";
// Consultant mode ("Your IDA, working in a client's business", 17 Nov 2026): what IDA understood, what was sent
// to the client's owner, and what the owner answered.
import { OwnerAnswerCard, ReadbackCard, SentForApprovalCard } from "../../ida/InClientCards";
import { ContentPlanChatCard } from "../knowledge/ContentPlanChatCard";
import { ContentActionCard } from "../knowledge/ContentActionCard";
import { DocsFilterLine } from "../../ida/ChatPane";
import { NewsletterChatCard } from "../knowledge/NewsletterChatCard";
import { PlanInterviewInline } from "../../ida/PlanInterview";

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

/**
 * What the Skip button sends (walk 18 Nov 2026: "Skip this one." made IDA ask what it meant and repeat the
 * question). LUMEN's plan chat reads an answer starting "Skip this question" as: leave it out, ask the next.
 */
export function skipAnswer(question: string): string {
  return `Skip this question: "${String(question || "").slice(0, 200)}"`;
}

/**
 * Bold markers a model wrote anyway are taken out (LUMEN asks for plain text, but a rewrite's answer came back with
 * "**Wording:**" drawn as asterisks, found clicking Rewrite on brand on :5173, 19 Nov 2026: N-ASK-IDA-RAW-BOLD). PURE.
 */
export function plainText(text: string): string {
  return String(text || "").replace(/\*\*([^*\n]+?)\*\*/g, "$1").replace(/__([^_\n]+?)__/g, "$1");
}

/** Plain words (LUMEN sends plain text, never markdown), with numbered or bulleted lines laid out. */
export function DoText({ text: raw }: { text: string }) {
  const text = plainText(raw);
  const lines = text.split("\n");
  const LIST = /^\s*(\d{1,3}[.)]|[-*•])\s+(.*)$/;
  if (!lines.some((l) => LIST.test(l))) return <span className="whitespace-pre-line break-words">{text}</span>;
  return (
    <span className="block break-words">
      {lines.map((l, i) => {
        const m = LIST.exec(l);
        if (!l.trim()) return <span key={i} className="block h-2" />;
        return m
          // A line that carries its own number after the list's ("1. 1. Of the three ...") shows one number (Codex r11 write-this-months-posts).
          ? <span key={i} className="mt-0.5 flex gap-1.5"><span className="w-5 flex-shrink-0 text-right">{m[1]}</span><span className="min-w-0 flex-1">{/^\d{1,3}[.)]/.test(m[1]) ? m[2].replace(/^\d{1,3}[.)]\s+/, "") : m[2]}</span></span>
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

// A reminders card shows every selected invoice and the email words up front, never five of twelve (Codex r9 chase-late-invoices).
const EVERY_LINE: ReadonlySet<string> = new Set(["send.invoice_reminder"]);

export interface PermissionCardProps {
  request: PermissionRequest;
  answered?: Answered | null;
  busy?: boolean;
  onChoose: (requestId: string, choice: PermissionChoice, change?: string, pick?: SchedulePicked) => void;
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
  const [allLines, setAllLines] = useState(false);
  // Push the week (Codex 9 Dec 2026): the jobs come under a heading per day pair, each opened on its own.
  const split = splitGroups(request);
  const [openGroups, setOpenGroups] = useState<ReadonlySet<number>>(new Set());
  const allOpen = split.groups.length > 0 && openGroups.size === split.groups.length;
  const box = useRef<HTMLTextAreaElement>(null);
  // Social Media's switch-on card: the day and the time start EMPTY; Turn it on waits for both (scope 4.1).
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const needsPick = !!request.pick;
  const picked: SchedulePicked | undefined = needsPick && day && time ? { run_day: day, run_time: time } : undefined;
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
      {split.groups.length > 0 && (
        <div className="mt-1.5 space-y-1" data-do-groups>
          {split.groups.map((g, gi) => (
            <details
              key={g.title + gi}
              open={openGroups.has(gi)}
              onToggle={(e) => { const on = (e.currentTarget as HTMLDetailsElement).open; setOpenGroups((cur) => { if (cur.has(gi) === on) return cur; const n = new Set(cur); if (on) n.add(gi); else n.delete(gi); return n; }); }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1"
              data-do-group
            >
              <summary className="cursor-pointer text-[12px] font-semibold text-slate-900">{g.title}</summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[12px]">{g.lines.map((b, i) => <li key={i}><DoText text={b} /></li>)}</ul>
            </details>
          ))}
          <button type="button" className="text-[12px] font-semibold text-slate-900 underline" onClick={() => setOpenGroups(allOpen ? new Set() : new Set(split.groups.map((_, i) => i)))} data-do-groups-all>
            {split.groups.every((g) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/.test(g.title)) ? (allOpen ? "Close every day" : "Open every day") : (allOpen ? "Close all" : "Open all")}
          </button>
        </div>
      )}
      {split.plain.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[12px]">
          {shownBullets(split.plain, allLines || EVERY_LINE.has(request.kind)).map((b, i) => <li key={i}><DoText text={b} /></li>)}
        </ul>
      )}
      {split.plain.length > CARD_LINES_SHOWN + 1 && !EVERY_LINE.has(request.kind) && (
        <button type="button" className="mt-0.5 text-[12px] font-semibold text-slate-900 underline" onClick={() => setAllLines((v) => !v)} aria-expanded={allLines} data-do-permission-all>
          {allLines ? "Show fewer" : `Show all ${split.plain.length}`}
        </button>
      )}
      {request.previews.length > 0 && (
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px]" data-do-previews>
          {request.previews.map((p) => <PortalLink key={p.href + p.label} link={p} onOpen={onOpen} />)}
        </p>
      )}
      {needsPick && !done && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]" data-do-pick>
          <label htmlFor={`${boxId}-day`} className="font-semibold text-slate-700">{request.pick!.label}</label>
          <select id={`${boxId}-day`} value={day} onChange={(e) => setDay(e.target.value)} className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5" data-do-pick-day>
            <option value="">Choose a day</option>
            {PICK_DAYS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
          <label htmlFor={`${boxId}-time`} className="text-slate-700">at</label>
          <select id={`${boxId}-time`} value={time} onChange={(e) => setTime(e.target.value)} className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5" data-do-pick-time>
            <option value="">Choose a time</option>
            {PICK_TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      )}
      {(request.askedBy || request.usageText || request.undoText) && (
        <p className="mt-1.5 text-[11px] text-slate-600" data-do-usage>{[request.askedBy, request.usageText, request.undoText].filter(Boolean).join(" ")}</p>
      )}
      {done ? (
        <p className={`mt-2 text-[12px] font-semibold ${answered!.choice === "no" && !answered!.change ? "text-slate-700" : TONE.ok.text}`} role="status" data-do-answered={answered!.expired ? "expired" : answered!.change ? "change" : answered!.choice}>
          {answeredWords(answered!.choice, answered!.change, request.alwaysLabel, !!answered!.expired, request.kind)}
        </p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-1.5" aria-busy={busy || undefined}>
            {permissionButtons(request).map((b) => {
              const disabled = busy || !!answered?.sending;
              if (b.key === "allow_once") return <button key={b.key} type="button" disabled={disabled || (needsPick && !picked)} title={needsPick && !picked ? "Choose the day and the time first" : undefined} onClick={() => onChoose(request.id, "allow_once", undefined, picked)} className={BTN} style={OK_STYLE} data-do-choice="allow_once">{b.label}</button>;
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
      <b>{part.ok === false ? "Not done." : part.started ? "Started." : "Done."}</b> <DoText text={part.summary} />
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
  onChoose: (requestId: string, choice: PermissionChoice, change?: string, pick?: SchedulePicked) => void;
  onUndo: (actionId: string) => void;
  onOpen?: (href: string) => void;
  /** The playbook cards answered (by card id) and the answer handler; without onCard a card is shown, not answerable. */
  cards?: DoState["cards"];
  onCard?: (cardId: string, answer: CardAnswer, words: string) => void;
  /** The panel's Show work: "See it all in the full chat". */
  onSeeAll?: (() => void) | null;
  /** The phone: Show work opens its own screen. */
  onShowWork?: (() => void) | null;
  /** Preview the page on a website change card (PLAN_IDA_WORK 7.6). */
  loadPreview?: (proposalId: string) => Promise<WebsiteChangeView | null>;
}

/**
 * Whether a bubble part draws anything (8 Dec 2026, clicked on IA's production Ask IDA: an empty IDA bubble stood under
 * the owner-words card because the turn's last parts, the how record and an empty sources list, draw nothing). PURE.
 */
export function bubbleDraws(p: Part): boolean {
  switch (p.type) {
    case "text": return String(p.text || "").trim().length > 0;
    case "link": return true;
    case "sources": return lookedAtOfParts([p]).length > 0;
    case "suggestions": return (p.items || []).length > 0;
    case "question": return true;
    default: return false;
  }
}

/** One IDA turn, part by part, beside IDA's orb, with where IDA routed it on top. */
export function ArgusDoParts({ parts, answered, undone, busy, onAsk, onChoose, onUndo, onOpen, cards = {}, onCard, onSeeAll, onShowWork, loadPreview }: ArgusDoPartsProps) {
  const hops = routesOfTurn(parts, answered, cards);
  const routed = new Set(hops.filter((h) => !h.lookup).map((h) => h.what));
  // The text, links, sources and suggestions sit in ARGUS's bubble; the cards stand on their own (as the mockup draws them).
  const groups: Array<{ card: boolean; parts: Array<{ p: Part; i: number }> }> = [];
  parts.forEach((p, i) => {
    const card = p.type === "permission" || p.type === "done" || p.type === "steps" || p.type === "refused" || p.type === "card" || p.type === "social_plan"
      || p.type === "readback" || p.type === "sent_for_approval" || p.type === "owner_answer" || p.type === "strategy_flow" || p.type === "content_plan" || p.type === "content_action" || p.type === "newsletter"
      // IDA's Documents pane setting (8 Dec 2026, clicked on the review stack): drawn as a card so it runs and shows; in the
      // bubble it drew nothing and the pane never hid what IDA said it hid.
      || p.type === "docs_filter";
    // A part that draws nothing never opens (or joins) a bubble: no empty IDA bubble under a card.
    if (!card && !bubbleDraws(p)) return;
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
            {g.parts.map(({ p, i }) => <BubblePart key={i} p={p} busy={busy} onAsk={onAsk} onOpen={onOpen} onSeeAll={onSeeAll} onShowWork={onShowWork} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function BubblePart({ p, busy, onAsk, onOpen, onSeeAll, onShowWork }: { p: Part; busy: boolean; onAsk: (text: string) => void; onOpen?: (href: string) => void; chatShare?: number | null; onSeeAll?: (() => void) | null; onShowWork?: (() => void) | null }) {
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
      return <div data-do-part="sources"><ShowWork items={lookedAtOfParts([p])} onSeeAll={onSeeAll} onShow={onShowWork} /></div>;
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
    case "question":
      // One question at a time with answer chips from the business's own pages (the plan chat, scope 4.1).
      return (
        <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2" data-do-part="question" data-tour="ida-plan-question">
          {p.step && p.total ? <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Question {p.step} of {p.total}</span> : null}
          <b className="block text-slate-900">{p.question}</b>
          {/* A question with no Skip button (IDA asking about a crew line, 17 Nov 2026) says its note first, and
              its own "Skip the line" answer is one of the chips; the plan chat keeps its Skip button and its order. */}
          {p.note && !p.skip && <span className="mt-0.5 block text-[11px] text-slate-600">{p.note}</span>}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {p.chips.filter((c) => !p.skip || !/^skip\b/i.test(c.trim())).map((c) => <button key={c} type="button" disabled={busy} onClick={() => onAsk(c)} className={PLAIN} data-do-chip={c}>{c}</button>)}
            {p.skip && <button type="button" disabled={busy} onClick={() => onAsk(skipAnswer(p.question))} className={`${PLAIN} text-slate-600`} data-do-chip-skip>Skip</button>}
          </div>
          {p.note && p.skip && <span className="mt-1 block text-[11px] text-slate-600">{p.note}</span>}
        </div>
      );
    default:
      return null;
  }
}

/** The draft Social plan as a card in the chat (mockup section 1): its headings, and the plan's page. */
export function SocialPlanCard({ part, onOpen }: { part: Extract<Part, { type: "social_plan" }>; onOpen?: (href: string) => void }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800" data-do-part="social_plan" data-tour="ida-social-plan-card">
      <h4 className="text-[13px] font-bold text-slate-900">Your Social plan{part.saved ? "" : " · draft"}</h4>
      <dl className="mt-1.5 space-y-1">
        {part.sections.map((s) => (
          <div key={s.heading} className="grid grid-cols-[7.5rem_1fr] gap-2 text-[12px]">
            <dt className="font-semibold text-slate-700">{s.heading}</dt>
            <dd className="min-w-0 whitespace-pre-line break-words text-slate-800">{s.text}</dd>
          </div>
        ))}
      </dl>
      {part.link && <p className="mt-2 text-[12px]"><PortalLink link={{ ...part.link, label: "Open the full plan" }} onOpen={onOpen} /></p>}
    </div>
  );
}

function CardPart({ p, answered, undone, busy, onChoose, onUndo, onOpen, cards, onCard, routed, loadPreview }: {
  p: Part;
  answered: Record<string, Answered>;
  undone: Record<string, { sending: boolean; words: string | null }>;
  busy: boolean;
  onChoose: (requestId: string, choice: PermissionChoice, change?: string, pick?: SchedulePicked) => void;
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
    case "social_plan":
      return <SocialPlanCard part={p} onOpen={onOpen} />;
    case "readback":
      return <ReadbackCard part={p} />;
    case "sent_for_approval":
      // Take it back answers the waiting action (the consultant's own); what it became is the chat's answered map.
      return <SentForApprovalCard part={p} answered={answered[p.actionId] || null} busy={busy} onTakeBack={(id) => onChoose(id, "take_back")} onOpen={onOpen} />;
    case "owner_answer":
      return <OwnerAnswerCard part={p} onOpen={onOpen} />;
    case "strategy_flow":
      // The strategy interview (A-SBP-CONSULTANT-FLOW), as a conversation. ArgusDoChat draws it itself; this is any other host.
      return <PlanInterviewInline piece={p.piece} year={p.year} />;
    case "content_plan":
      // The month plan in the chat (D-IDA-CONTENT-PLAN-NOT-IN-CHAT): progress, the topics, the questions and the drafts.
      return <ContentPlanChatCard month={p.month} roles={p.roles} />;
    case "newsletter":
      // The newsletter IDA wrote with the owner: the website version, the email version, when it goes out, Approve.
      return <NewsletterChatCard issueId={p.issueId} action={p.action} />;
    case "docs_filter":
      // The Documents pane without what is approved or sent, or all of it again (ask-ida-owner-words-1208).
      return <DocsFilterLine hide={p.hide} titles={p.titles} at={p.at} scope={p.scope} />;
    case "content_action":
      // What the owner asked for in words, done here with their own sign-in, then the previews (D-IDA-NOT-A-REAL-CHAT).
      return <ContentActionCard {...p} />;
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
