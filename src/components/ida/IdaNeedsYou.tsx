// IdaNeedsYou - Ask IDA's Needs you (MOCKUP_IDA_CHAT_2026-11-16 question 3, Recommended (b): everything
// waiting for the owner's OK; lib/idaNeedsYou.ts reads it, hooks/useIdaNeedsYou.ts answers it).
//
//   panel   the bigger panel's Needs you list: "Waiting for your OK" with Open the full list, one row per
//           item (its product's dot, what waits, where it came from) with its quick answers inline
//   page    the full chat's approvals view (?view=needs): the words, the filters (All, From your chats,
//           From your agents, From workflows) and a card per item with every answer the item has: a chat's
//           card has the permission card's own buttons (Allow once, Always allow ..., Change something,
//           No) and Open the chat; an agent's draft Review and approve (its role's Needs you) and its page;
//           a workflow's Send them / Don't send (or Approve / Skip) and Open the workflow; a hand-off batch (drafts
//           from the person's own AI app, 16 Nov 2026) its origin chip, where they landed, the brand counts, Open
//           the drafts and Not now (no approve-all)
// Nothing here sends anything itself: each button calls the hook's answer, which goes through the route
// the item's own page uses.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { productColor, TONE, textOnColor } from "../../config/productTheme";
import { BACK_TO_CHAT, NEEDS_EMPTY, NEEDS_FULL_LIST, NEEDS_HEAD, NEEDS_INTRO, NEEDS_INTRO_HOME_TEAM, NEEDS_LABEL } from "../../lib/askIda";
import { HOME_TEAM } from "../../config/featureFlags";
import { PRODUCT_NAMES } from "../../lib/idaRouting";
import { HELD_EDIT_WORDS } from "../../lib/team";
import { oneLineOf } from "../argus/team/NeedsYouList";
import { NEEDS_YOU_ROUTE } from "../../lib/chatWorkflows";
import { IDA_AGENTS_ROUTE } from "../../lib/idaSettings";
import { NEEDS_FAILED, NEEDS_FILTERS, NEEDS_TYPES, NO_SEL, passes, typeOfItem, answeredGone, type NeedsPageResult, type NeedsFrom, facetsOf, filterItems, selFromParams, selToParams, type NeedsItem, type NeedsSel } from "../../lib/idaNeedsYou";
import type { IdaNeeds } from "../../hooks/useIdaNeedsYou";
import { PermissionCard } from "../argus/do/ArgusDoParts";
import { IDA_ACCENT, IDA_DARK } from "./IdaParts";
// A card a consultant's IDA sent to this business's owner (17 Nov 2026): the approved mockup's owner card.
import { OwnerApprovalCard } from "./InClientCards";

const LINK_BTN = "font-semibold underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50";
const BTN = "inline-flex items-center rounded-md border px-2.5 py-1 text-[12px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50";
const PLAIN = `${BTN} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
const GO = { background: IDA_ACCENT, borderColor: IDA_ACCENT, color: textOnColor(IDA_ACCENT) };
/** A hand-off batch's brand counts (the drafts list's bands). */
const BATCH_TONE: Record<string, string> = { on: "bg-emerald-50 text-emerald-800 ring-emerald-200", drift: "bg-amber-50 text-amber-900 ring-amber-200", off: "bg-rose-50 text-rose-800 ring-rose-200", none: "bg-slate-50 text-slate-600 ring-slate-200" };
/** The amber of a count waiting for the owner's OK (Amber 700: white on it reads at 5:1). */
export const NEEDS_AMBER = "#B45309";

function Dot({ item, size = 10 }: { item: NeedsItem; size?: number }) {
  return <i className="inline-block flex-none rounded-full" style={{ width: size, height: size, background: item.product ? productColor(item.product) : "#94A3B8" }} aria-hidden />;
}

function Said({ words }: { words: { ok: boolean; words: string } | undefined }) {
  if (!words) return null;
  return <p className={`mt-1 text-[11px] font-semibold ${words.ok ? TONE.ok.text : TONE.bad.text}`} role={words.ok ? "status" : "alert"} data-ida-needs-said>{words.words}</p>;
}

/** The quick answers of a row in the panel (the mockup's "From this chat · Allow once · Review"). */
function QuickActions({ item, needs, busy, onReview }: { item: NeedsItem; needs: IdaNeeds; busy: boolean; onReview: (item: NeedsItem) => void }) {
  const a = item.action;
  const sep = <span aria-hidden> &middot; </span>;
  switch (a.kind) {
    case "week":
      return (
        <>
          {sep}<button type="button" disabled={busy} onClick={() => needs.approveWeek(item)} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="approve_week">Approve the week</button>
          {sep}<Link to={a.href} className={LINK_BTN} data-ida-needs-quick="open_social">Open in Social Hub</Link>
        </>
      );
    case "permission":
      // The consultant's own view of a card that waits for the client's owner: nothing to answer, only to take back.
      if (a.waitingOn) {
        return (
          <>
            {sep}<button type="button" disabled={busy} onClick={() => needs.answer(item, "take_back")} className={LINK_BTN} data-ida-needs-quick="take_back">Take it back</button>
            {sep}<button type="button" onClick={() => onReview(item)} className={LINK_BTN} data-ida-needs-quick="review">Open the chat</button>
          </>
        );
      }
      // A card a consultant's IDA sent to the owner: Approve here, or read the whole card first (Review).
      if (a.owner && a.request.owner) {
        return (
          <>
            {sep}<button type="button" disabled={busy} onClick={() => needs.answer(item, "allow_once")} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="approve">{a.request.owner.approveLabel}</button>
            {sep}<button type="button" onClick={() => onReview(item)} className={LINK_BTN} data-ida-needs-quick="review">Review</button>
          </>
        );
      }
      // A card with a pick (Social Media's day and time) is answered on the card itself (Review).
      if (a.request.pick) {
        return (
          <>
            {sep}<button type="button" onClick={() => onReview(item)} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="choose_day">Choose a day</button>
            {sep}<button type="button" disabled={busy} onClick={() => needs.answer(item, "no")} className={LINK_BTN} data-ida-needs-quick="no">Not now</button>
          </>
        );
      }
      return (
        <>
          {sep}<button type="button" disabled={busy} onClick={() => needs.answer(item, "allow_once")} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="allow_once">{a.request.kind === "helpers.turn_on" ? "Turn it on" : a.request.kind === "social.plan_save" ? "Save it" : "Allow once"}</button>
          {sep}<button type="button" onClick={() => onReview(item)} className={LINK_BTN} data-ida-needs-quick="review">Review</button>
        </>
      );
    case "batch":
      return (
        <>
          {sep}<Link to={a.href} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="open_drafts">Open the drafts</Link>
          {sep}<button type="button" disabled={busy} onClick={() => needs.batchNotNow(item)} className={LINK_BTN} data-ida-needs-quick="not_now">Not now</button>
        </>
      );
    case "review":
    case "open":
      return <>{sep}<Link to={a.href} className={LINK_BTN} data-ida-needs-quick="review">Review</Link></>;
    case "approval":
      return (
        <>
          {sep}<button type="button" disabled={busy} onClick={() => needs.decideApproval(item, "approve")} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="send">Send them</button>
          {sep}<button type="button" disabled={busy} onClick={() => needs.decideApproval(item, "decline")} className={LINK_BTN} data-ida-needs-quick="dont">Don&rsquo;t send</button>
        </>
      );
    case "decision":
      return (
        <>
          {sep}<button type="button" disabled={busy} onClick={() => needs.decideRun(item, "approve")} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="approve">Approve</button>
          {sep}<button type="button" disabled={busy} onClick={() => needs.decideRun(item, "skip")} className={LINK_BTN} data-ida-needs-quick="skip">Skip</button>
        </>
      );
    case "held":
      return (
        <>
          {sep}<button type="button" disabled={busy} onClick={() => needs.decideHeld(item, "approve")} className={LINK_BTN} style={{ color: IDA_ACCENT }} data-ida-needs-quick="send">Send it now</button>
          {sep}<button type="button" disabled={busy} onClick={() => needs.decideHeld(item, "skip")} className={LINK_BTN} data-ida-needs-quick="dont">Don&rsquo;t send</button>
        </>
      );
    default:
      return null;
  }
}

/** The full list's address on Ask IDA (?view=needs plus its filters). */
const NEEDS_BASE_PARAMS: Readonly<Record<string, string>> = Object.freeze({ view: "needs" });

/** How many rows the panel's list shows before "Show the other N". */
export const PANEL_ROWS = 8;

/** The bigger panel's list (and the phone's): one row per item. */
export function NeedsPanelList({ needs, currentChatId, onFullList, onReview }: {
  needs: IdaNeeds;
  /** The chat open in the panel: its own items say "From this chat". */
  currentChatId: string | null;
  /** Open the full list: the full chat's Needs you (the panel never navigates on its own). */
  onFullList: () => void;
  /** Review on a chat's card: open its chat (or the full list when the chat is not in this account's list). */
  onReview: (item: NeedsItem) => void;
}) {
  const { state } = needs;
  // A long list is a short one first (agent output r3, 9 Dec 2026: 93 rows in a row): the "From" chips narrow it, and it
  // shows the first PANEL_ROWS with a button for the rest. The full list (Open the full list) has every filter.
  const [from, setFrom] = useState<"all" | NeedsFrom>("all");
  const [all, setAll] = useState(false);
  const facets = useMemo(() => facetsOf(state.items, { ...selFromParams(new URLSearchParams()), from }, state.counts.all - state.items.length), [state.items, state.counts.all, from]);
  const narrowed = useMemo(() => filterItems(state.items, { ...selFromParams(new URLSearchParams()), from }), [state.items, from]);
  const shownRows = all || narrowed.length <= PANEL_ROWS + 2 ? narrowed : narrowed.slice(0, PANEL_ROWS);
  return (
    <div className="flex flex-col gap-1" data-ida-needs="panel">
      <span className="mt-1 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {NEEDS_HEAD}
        <button type="button" onClick={onFullList} className="normal-case tracking-normal underline" style={{ color: IDA_ACCENT }} data-ida-needs-full>{NEEDS_FULL_LIST}</button>
      </span>
      {answeredGone(state).map((a) => <Said key={a.key} words={a} />)}
      {state.loading && !state.loaded && <p className="px-2 text-xs text-slate-500" role="status">Loading...</p>}
      {state.failures.map((f) => <p key={f} className={`rounded px-2 py-1 text-[11px] ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">{f}</p>)}
      {state.loaded && state.items.length === 0 && <p className="px-2 text-xs text-slate-500" data-ida-needs-empty>{NEEDS_EMPTY}</p>}
      {state.items.length > PANEL_ROWS && (
        <div className="flex flex-wrap gap-1 px-1" role="group" aria-label="Where from" data-ida-needs-panel-filters>
          {NEEDS_FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={from === f.key} onClick={() => { setFrom(f.key); setAll(false); }}
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${from === f.key ? "text-white" : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50"}`}
              style={from === f.key ? { background: IDA_DARK, borderColor: IDA_DARK } : undefined} data-ida-needs-panel-filter={f.key}>
              {f.label} {facets.from[f.key]}
            </button>
          ))}
        </div>
      )}
      {shownRows.map((it) => {
        const mine = it.action.kind === "permission" && !!currentChatId && it.action.chatId === currentChatId;
        return (
          <div key={it.key} className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-[13px] text-slate-900" data-ida-needs-row={it.from}>
            <span className="pt-1.5"><Dot item={it} /></span>
            <span className="min-w-0 flex-1">
              <span className="block">{it.title}</span>
              {it.held && <small className="block text-[11px] font-semibold text-amber-900" data-ida-needs-row-held>Held: {it.heldWords ? oneLineOf(it.heldWords) : "waiting for you to change the words"}</small>}
              <small className="block text-[11px] text-slate-500">
                {mine ? (it.action.kind === "permission" && it.action.waitingOn ? `${it.source} · from this chat` : "From this chat") : it.source}
                <QuickActions item={it} needs={needs} busy={state.busy === it.key} onReview={onReview} />
              </small>
              <Said words={state.said[it.key]} />
            </span>
          </div>
        );
      })}
      {narrowed.length <= shownRows.length && state.more && (
        <button type="button" disabled={state.loadingMore} onClick={() => needs.showMore()} className="mx-1 mt-0.5 self-start text-[12px] font-semibold underline" style={{ color: IDA_ACCENT }} data-ida-needs-panel-showmore>
          {state.loadingMore ? "Loading..." : "Show more"}
        </button>
      )}
      {narrowed.length > shownRows.length && (
        <button type="button" onClick={() => setAll(true)} className="mx-1 mt-0.5 self-start text-[12px] font-semibold underline" style={{ color: IDA_ACCENT }} data-ida-needs-panel-more>
          Show the other {narrowed.length - shownRows.length}
        </button>
      )}
    </div>
  );
}

/** One card in the full chat's approvals view. */
function NeedsCard({ item, needs, onOpenChat }: { item: NeedsItem; needs: IdaNeeds; onOpenChat: (item: NeedsItem) => void }) {
  const { state } = needs;
  const busy = state.busy === item.key;
  const a = item.action;
  const color = item.product ? productColor(item.product) : "#94A3B8";
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800" style={{ borderLeft: `4px solid ${color}` }} data-ida-needs-card={item.from}>
      <div className="flex flex-wrap items-center gap-2">
        {item.product && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-px text-xs font-semibold text-slate-900">
            <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden />{PRODUCT_NAMES[item.product]}
          </span>
        )}
        <span className="text-[11px] text-slate-500" data-ida-needs-from>{item.source}</span>
      </div>
      {!(a.kind === "permission" && a.owner && a.request.owner) && <b className="text-slate-900">{item.title}</b>}
      {item.sub && a.kind !== "permission" && <span className="text-[12px] text-slate-600">{item.sub}</span>}
      {item.held && item.heldWords && (
        <span className="rounded bg-amber-50 px-2 py-1 text-[12px] text-amber-950 ring-1 ring-amber-200" data-ida-needs-held-words><b>Held:</b> {item.heldWords}</span>
      )}
      {a.kind === "permission" && a.owner && a.request.owner && (
        <OwnerApprovalCard
          title={a.request.title} card={a.request.owner} createdAt={item.at} busy={busy}
          onAnswer={(choice, reason) => needs.answer(item, choice, reason || null)}
        />
      )}
      {a.kind === "permission" && a.waitingOn && (
        <>
          {a.request.bullets.length > 0 && <ul className="list-disc space-y-0.5 pl-5 text-[12px]">{a.request.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
          <p className="text-[12px] font-semibold text-slate-700" data-ida-needs-waiting-on>Waiting on {a.waitingOn}. You can't approve this one; {a.waitingOn} does.</p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" disabled={busy} onClick={() => needs.answer(item, "take_back")} className={PLAIN} data-ida-needs-take-back>Take it back</button>
            <button type="button" onClick={() => onOpenChat(item)} className={PLAIN} data-ida-needs-open-chat>Open the chat</button>
          </div>
        </>
      )}
      {a.kind === "permission" && !a.owner && !a.waitingOn && (
        <>
          <PermissionCard request={a.request} busy={busy} titled={false} onChoose={(_id, choice, change, pick) => needs.answer(item, choice, change, pick)} />
          <div><button type="button" onClick={() => onOpenChat(item)} className={PLAIN} data-ida-needs-open-chat>Open the chat</button></div>
        </>
      )}
      {a.kind === "week" && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" disabled={busy} onClick={() => needs.approveWeek(item)} className={BTN} style={GO} data-ida-needs-approve-week>Approve the week</button>
          <Link to={a.href} className={PLAIN} data-ida-needs-open-social>Open in Social Hub</Link>
        </div>
      )}
      {a.kind === "batch" && (
        <>
          <span data-tour="handoff-needs-card" className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${a.referenceOnly ? "bg-slate-100 text-slate-700" : "bg-violet-50 text-violet-800"}`} data-origin-chip>{a.chip}</span>
          <ul className="space-y-0.5 text-[12px]" data-ida-needs-batch-homes>
            {a.homes.map((h) => <li key={h.href}><Link to={h.href} className="underline">{h.words}</Link></li>)}
          </ul>
          {a.planLine && <span className="text-[12px] text-slate-700" data-ida-needs-batch-plan>{a.planLine}</span>}
          {a.notLoaded.length > 0 && <span className="text-[11px] text-slate-500">Not loaded: {a.notLoaded.join(", ")}</span>}
          {a.brand.length > 0 && (
            <div className="flex flex-wrap gap-1" data-ida-needs-batch-brand>
              {a.brand.map((c) => <span key={c.band} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${BATCH_TONE[c.band]}`}>{c.words}</span>)}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            <Link to={a.href} className={BTN} style={GO} data-ida-needs-open-drafts>Open the drafts</Link>
            <button type="button" disabled={busy} onClick={() => needs.batchNotNow(item)} className={PLAIN} data-ida-needs-not-now>Not now</button>
          </div>
        </>
      )}
      {(a.kind === "review" || a.kind === "open") && (
        <div className="flex flex-wrap gap-1.5">
          {a.kind === "review" && a.editHref && <Link to={a.editHref} className={BTN} style={GO} data-ida-needs-edit>Edit the words</Link>}
          {a.kind === "review" && a.editHref && <span className="self-center text-[11px] text-amber-900" data-ida-needs-edit-note>{HELD_EDIT_WORDS}</span>}
          <Link to={a.href} className={a.kind === "review" && a.editHref ? PLAIN : BTN} style={a.kind === "review" && a.editHref ? undefined : GO} data-ida-needs-review>{a.kind === "review" ? (a.editHref ? "Review" : "Review and approve") : "Review"}</Link>
          {a.kind === "review" && a.openHref && <Link to={a.openHref} className={PLAIN}>{a.openLabel || "Open it"}</Link>}
        </div>
      )}
      {a.kind === "approval" && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" disabled={busy} onClick={() => needs.decideApproval(item, "approve")} className={BTN} style={GO} data-ida-needs-send>Send them</button>
          <button type="button" disabled={busy} onClick={() => needs.decideApproval(item, "decline")} className={PLAIN} data-ida-needs-dont>Don&rsquo;t send</button>
          <Link to={NEEDS_YOU_ROUTE} className={PLAIN}>Open the workflow</Link>
        </div>
      )}
      {a.kind === "decision" && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" disabled={busy} onClick={() => needs.decideRun(item, "approve")} className={BTN} style={GO}>Approve</button>
          <button type="button" disabled={busy} onClick={() => needs.decideRun(item, "skip")} className={PLAIN}>Skip</button>
          <Link to={NEEDS_YOU_ROUTE} className={PLAIN}>Open the workflow</Link>
        </div>
      )}
      {a.kind === "held" && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" disabled={busy} onClick={() => needs.decideHeld(item, "approve")} className={BTN} style={GO}>Send it now</button>
          <button type="button" disabled={busy} onClick={() => needs.decideHeld(item, "skip")} className={PLAIN}>Don&rsquo;t send</button>
          <Link to={NEEDS_YOU_ROUTE} className={PLAIN}>Open the workflow</Link>
        </div>
      )}
      <Said words={state.said[item.key]} />
    </div>
  );
}

// The filters, one row (Brandon 12 Dec 2026, on four rows of 16 pills: "This is too many pill filter options. Figure out a
// better way to filter this please."). The design he approved (reviews/needs-filter-1212, passed Codex, DeepSeek and Qwen in
// round 9): a Held only button, then From (only when items come from more than one place), Product and Type dropdowns, each
// choice with the count it would show; on a phone the dropdowns sit behind one Filters button. Picks show as removable tags,
// one status line says what is showing, Clear filters resets. The picks stay in the address as before.
const FROM_WORDS: Record<"all" | NeedsFrom, string> = { all: "Everywhere", chat: "Your chats", agent: "Your agents", workflow: "Workflows" };
const FIELD = "flex min-h-[44px] items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white pl-2.5 pr-1 text-xs font-semibold text-slate-600 sm:min-h-[40px] sm:justify-start";
const SELECT = "min-h-[44px] min-w-0 flex-1 cursor-pointer border-0 bg-transparent px-1 text-sm font-bold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:min-h-[38px] sm:max-w-[200px] sm:flex-none";
const TOGGLE = "min-h-[44px] rounded-lg border px-3 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:min-h-[40px]";

type Picked = Array<{ key: "from" | "product" | "type" | "held"; label: string }>;

function NeedsFilterBar({ sel, facets, items, unreadChats, pick, fieldRefs, incomplete = false, loaded = true }: {
  sel: NeedsSel; facets: ReturnType<typeof facetsOf>; items: readonly NeedsItem[]; unreadChats: number; pick: (patch: Partial<NeedsSel>) => void;
  incomplete?: boolean; loaded?: boolean; fieldRefs: React.MutableRefObject<Record<string, HTMLElement | null>>;
}) {
  const [open, setOpen] = useState(false);
  const fxId = useId();
  // From shows only the places the queue really has (chat cards not read yet count as chats), Codex built-screen grade 13 Dec.
  const sources = new Set(items.map((i) => i.from));
  if (unreadChats > 0) sources.add("chat");
  const fromKeys = (["chat", "agent", "workflow"] as NeedsFrom[]).filter((k) => sources.has(k));
  // Product: shown whenever any item names one; a product picked by a link is listed even with nothing waiting for it; All
  // products counts every item the other filters keep (items with no product too).
  const products = sel.product !== "all" && !facets.product.some((p) => p.key === sel.product) ? [...facets.product, { key: sel.product, count: 0 }] : facets.product;
  const allProducts = items.filter((i) => passes(i, sel, "product")).length;
  // Every count is the items read; while chat cards are still unread the hint says so (Codex built-screen grade r2, 13 Dec).
  // Before the first read finishes no count is known: no "(0)" beside a link's picks (Codex built-screen grade r20).
  const n = (c: number) => (loaded ? ` (${c})` : "");
  const hint = !loaded ? "Counts are loading..." : `Counts reflect your other filters${unreadChats > 0 ? " and the items read so far" : ""}${incomplete ? "; a source could not be read" : ""}.`;
  // A caveat (unread items, a failed source) stays in sight on a phone with Filters closed, and Held only points at it.
  const caveat = unreadChats > 0 || incomplete || !loaded;
  const hintId = useId();
  const heldId = useId();
  // A From picked by a link for a place the queue does not have stays removable through its tag; it never makes the dropdown appear.
  const showFrom = fromKeys.length > 1;
  const fromAbsent = sel.from !== "all" && !fromKeys.includes(sel.from);
  const present = new Set(items.map(typeOfItem));
  if (unreadChats > 0) present.add("ask"); // unread chat cards are asks: the choice is there before they are read
  const types = facets.type.filter((t) => present.has(t.key) || t.count > 0 || sel.type === t.key);
  const nPicked = [sel.from !== "all", sel.product !== "all", sel.type !== "all"].filter(Boolean).length;
  const ref = (k: string) => (el: HTMLElement | null) => { fieldRefs.current[k] = el; };
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center" role="group" aria-label="Filter the list" data-ida-needs-filters="bar">
      <button type="button" className={`${TOGGLE} border-slate-300 bg-white text-slate-900 sm:hidden`} aria-expanded={open} aria-controls={fxId} onClick={() => setOpen((o) => !o)} ref={ref("fx")} data-ida-needs-fx>
        {nPicked ? `Filters (${nPicked})` : "Filters"}
      </button>
      <button
        type="button"
        ref={ref("held")}
        aria-pressed={sel.held}
        aria-describedby={caveat ? `${heldId} ${hintId}` : heldId}
        onClick={() => pick({ held: !sel.held })}
        className={`${TOGGLE} ${sel.held ? "border-amber-400 bg-amber-50 text-amber-800" : "border-slate-300 bg-white text-slate-900"}`}
        title="Drafts a check held: change the words, then approve"
        data-ida-needs-held={sel.held ? "held" : "all"}
      >
        {`Held only${n(facets.held)}`}
      </button>
      {/* What Held only does, first in its description (a caveat hint follows it; Codex built-screen grade r22). */}
      <span id={heldId} className="sr-only">{sel.held ? `Showing only the${loaded ? ` ${facets.held}` : ""} held drafts. Turn off to include the items that are not held.` : `Show only the${loaded ? ` ${facets.held}` : ""} drafts a check held.`}</span>
      <div id={fxId} className={`${open ? "col-span-2 grid gap-2" : "hidden"} sm:contents`}>
        {showFrom && (
          <label className={FIELD}>
            From
            <select ref={ref("from")} className={SELECT} value={sel.from} onChange={(e) => pick({ from: e.target.value as NeedsSel["from"] })} data-ida-needs-filter={sel.from}>
              <option value="all">{`${FROM_WORDS.all}${n(facets.from.all)}`}</option>
              {fromKeys.map((k) => <option key={k} value={k}>{`${FROM_WORDS[k]}${n(facets.from[k])}`}</option>)}
              {fromAbsent && <option value={sel.from}>{`${FROM_WORDS[sel.from]}${n(0)}`}</option>}
            </select>
          </label>
        )}
        {/* Product is always there (the approved design: only From comes and goes); with no named products it holds All products. */}
        {(
          <label className={FIELD}>
            Product
            <select ref={ref("product")} className={SELECT} value={sel.product} onChange={(e) => pick({ product: e.target.value as NeedsSel["product"] })} data-ida-needs-product={sel.product}>
              <option value="all">{`All products${n(allProducts)}`}</option>
              {products.map((p) => <option key={p.key} value={p.key}>{`${PRODUCT_NAMES[p.key]}${n(p.count)}`}</option>)}
            </select>
          </label>
        )}
        <label className={FIELD}>
          Type
          <select ref={ref("type")} className={SELECT} value={sel.type} onChange={(e) => pick({ type: e.target.value as NeedsSel["type"] })} data-ida-needs-type={sel.type}>
            <option value="all">{`All types${n(types.reduce((sum, t) => sum + t.count, 0))}`}</option>
            {types.map((t) => <option key={t.key} value={t.key}>{`${t.label}${n(t.count)}`}</option>)}
          </select>
        </label>
        {!caveat && <p className="text-xs text-slate-500 sm:hidden">{hint}</p>}
      </div>
      <p id={hintId} className={`col-span-2 text-xs text-slate-500 ${caveat ? "" : "hidden sm:block"}`}>{hint}</p>
    </div>
  );
}

/** The picks as words: the tags under the bar and the status line. */
function pickedOf(sel: NeedsSel): Picked {
  const out: Picked = [];
  if (sel.from !== "all") out.push({ key: "from", label: FROM_WORDS[sel.from] });
  if (sel.product !== "all") out.push({ key: "product", label: PRODUCT_NAMES[sel.product] });
  if (sel.type !== "all") out.push({ key: "type", label: NEEDS_TYPES.find((t) => t.key === sel.type)?.label ?? sel.type });
  if (sel.held) out.push({ key: "held", label: "Held only" });
  return out;
}

/** What the list is showing, in one line (said aloud when it changes). PURE. */
// `partial`: some chat cards are not read yet (Show more reads them), so a filtered count is "so far", never a final zero.
export function needsShowingWords(sel: NeedsSel, matches: number, visible: number, total: number, partial = false, action: "Show more" | "Try again" | "reading" | "none" = "Show more", incomplete = false): string {
  const picked = pickedOf(sel).map((p) => p.label);
  const held = sel.held ? "Held: a check flagged these drafts for edits before approval. " : "";
  // Paging (unread pages: "so far") and coverage (a source that could not be read: "in what could be read") combine; one
  // next step is named: checking, Try again, or Show more (Codex built-screen grades r8-r11).
  const all = incomplete ? `${total} waiting in what could be read` : `${total} waiting in all`;
  const next = action === "none" ? "" : action === "reading" ? " Checking for more matches..." : action === "Try again" ? " Try again to check for more matches." : " Show more checks for more matches.";
  if (!picked.length) return incomplete ? `Showing ${visible} of ${total} waiting in what could be read.` : `Showing ${visible} of all ${total} waiting.`;
  if (matches === 0 && partial) return `${held}0 matches for ${picked.join(" + ")} in the items read so far · ${all}.${next}`;
  if (matches === 0) return `${held}0 matches for ${picked.join(" + ")}${incomplete ? " in what could be read" : ""} · ${all}.${action === "none" ? "" : " Change or remove a filter."}`;
  return `${held}Showing ${visible} of ${matches} matches${partial ? " so far" : ""}${incomplete ? " in what could be read" : ""} (${picked.join(", ")}) · ${all}.`;
}

/** Unread chat cards are asks from chats with no product and no hold: can they match these picks? PURE. */
export function unreadCouldMatchSel(sel: NeedsSel): boolean {
  return (sel.from === "all" || sel.from === "chat") && (sel.type === "all" || sel.type === "ask") && !sel.held && sel.product === "all";
}

/** One set of picks' paging: how many show, whether a read is running, the line it said, whether it failed. */
interface Paging { key: string; limit: number; reading: boolean; said: string; failed: boolean; rev: number }
/** Where focus goes once a press's result is on screen; only carried out while its token is still owned. */
type FocusReq = { token: object; sel: string; at: string; id?: string; kind: "card" | "button" | "line" | "field" | "again"; key?: string; before?: Set<string> };
const freshPaging = (key: string): Paging => ({ key, limit: FIRST_SHOWN, reading: false, said: "", failed: false, rev: -1 });

/** The picks as one string (an address change that moves a pick ends a Show more read). PURE. */
export const selToParamsKey = (sel: NeedsSel): string => new URLSearchParams(selToParams(sel)).toString();

/** The list shows this many first; Show more adds MORE_STEP (the approved design: 8, then 20 at a time). */
export const FIRST_SHOWN = 8;
const MORE_STEP = 20;

/**
 * The full chat's approvals view (?view=needs): the words, the filters and a card per item. The filters (Where from, Held,
 * Product, Type) combine and are kept in the address (?from=agent&held=1&product=arion&type=blog), so a link can open a
 * filtered list (9 Dec 2026, Codex r8: one mixed list of 92 items).
 */
// Home > Work (build step 3, HOME_TEAM) shows this same list: its filters keep Home's own address (baseParams
// { tab: "work", chip: "needs" }). `head={false}` (Home): no second header or intro inside the list, the page's own title
// and the Needs your OK chip already say it (approved 13 Dec 2026). Ask IDA passes neither: its header stays.
export function NeedsPageView({ needs, onOpenChat, onBack, baseParams = NEEDS_BASE_PARAMS, backLabel = BACK_TO_CHAT, head = true }: {
  needs: IdaNeeds; onOpenChat: (item: NeedsItem) => void; onBack: () => void;
  baseParams?: Readonly<Record<string, string>>; backLabel?: string; head?: boolean;
}) {
  const { state } = needs;
  const [params, setParams] = useSearchParams();
  const loc = useLocation();
  const at = loc.key;
  const navFocusId = (loc.state as { needsFocus?: string } | null)?.needsFocus ?? null;
  const atRef = useRef(at);
  const focusSeq = useRef(0);
  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});
  const sel = useMemo(() => selFromParams(params), [params]);
  // Paging belongs to one set of picks (Codex built-screen grade r7): new picks, by a click or the address, render the first
  // 8 and a clean paging line in that same render, and a late write from an older press lands on its own key, not this one.
  const selKey = selToParamsKey(sel);
  const latestKey = useRef(selKey);
  const [pg, setPg] = useState<Paging>(() => freshPaging(selKey));
  const paging = pg.key === selKey ? pg : freshPaging(selKey);
  const setPaging = (key: string, patch: Partial<Paging>) => setPg((p) => ({ ...(p.key === key ? p : freshPaging(key)), ...patch }));
  const limit = paging.limit;
  // A pick changes only the four filter words in the address; every other word stays (Codex built-screen grade 13 Dec).
  const writeSel = (next: NeedsSel, focusId?: string): string => {
    const q = new URLSearchParams(params);
    for (const k of ["from", "held", "product", "type"]) q.delete(k);
    if (!q.toString()) for (const [k, v] of Object.entries(baseParams)) q.set(k, v);
    for (const [k, v] of Object.entries(selToParams(next))) q.set(k, v);
    endRun();
    setParams(q, { replace: true, state: focusId ? { needsFocus: focusId } : undefined });
    return selToParamsKey(next);
  };
  const pick = (patch: Partial<NeedsSel>, focusId?: string): string => writeSel({ ...sel, ...patch }, focusId);
  const shown = useMemo(() => filterItems(state.items, sel), [state.items, sel]);
  // Facets count the items read (unread chat cards are not mixed in), so a choice never advertises more than it shows.
  const facets = useMemo(() => facetsOf(state.items, sel, 0), [state.items, sel]);
  const picked = pickedOf(sel);
  const narrowed = picked.length > 0;
  const total = state.counts.all;
  const matches = narrowed ? shown.length : Math.max(total, shown.length);
  const visible = shown.slice(0, limit);
  const left = shown.length - visible.length;
  const unreadChats = Math.max(0, state.counts.all - state.items.length);
  // Unread chat cards are asks from chats with no product and no hold, so they can only match these picks.
  const partial = state.more && narrowed && unreadCouldMatchSel(sel);
  // After a tag or Clear filters, focus lands on a control that is on screen (the phone keeps the dropdowns closed) once the
  // new picks are committed, and only if the person has not gone somewhere else first (focus requests below).
  // The press makes the request first, then the navigation carrying its id.
  const focusAfter = (key: string, from: Element, go: (focusId: string) => string) => {
    const token = takeFocusToken(from, "field");
    const id = `nf-${++focusSeq.current}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const forSel = go(id);
    if (token) setFocusReq({ kind: "field", key, token, sel: forSel, at: atRef.current, id });
  };
  // Show more adds 20 matches: it reads page after page until 20 more match, the queue ends, or a read fails (Codex r2).
  // Reading more chat cards only helps when they could match the picks (Codex built-screen grade r3).
  const canReadMore = state.more && unreadCouldMatchSel(sel);
  // Show more (Codex built-screen grades r4-r7): one press reads page after page, each read saying read / end / failed with
  // the store revision it left, until 20 more match, the queue ends or a read fails. Each step waits until that revision is
  // on screen (never a timer; at once when nothing new was published). The batch (start, target) survives a failure, so
  // Try again finishes the same 20. Focus is owned by the press: it stays on the button while reading and moves at the end
  // (to the first new card, found by its key; to Try again; or to the line saying nothing more matched) only if the person
  // has not focused anything else meanwhile and the picks are the same. New picks or leaving the page end the press.
  const shownRef = useRef(shown);
  const visibleRef = useRef(visible);
  const pickRun = useRef(0);
  const pageBusy = useRef(false);
  const againBusy = useRef(false);
  const againLine = useRef<HTMLParagraphElement | null>(null);
  const batch = useRef<{ start: number; target: number; failedRev?: number } | null>(null);
  const moreBtn = useRef<HTMLButtonElement | null>(null);
  const moreLine = useRef<HTMLParagraphElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const showingLine = useRef<HTMLParagraphElement | null>(null);
  const shownRev = useRef(state.rev);
  // The picks and the list a press reads are the committed ones (published in a layout effect, never during a render that
  // React may throw away).
  const failuresRef = useRef(state.failures);
  useLayoutEffect(() => { latestKey.current = selKey; shownRef.current = shown; visibleRef.current = visible; failuresRef.current = state.failures; atRef.current = at; });
  const waiters = useRef<{ rev: number; who: "page" | "again"; done: (onScreen: boolean) => void }[]>([]);
  const cancelWaits = (who?: "page" | "again") => {
    const [gone, kept] = [waiters.current.filter((w) => !who || w.who === who), waiters.current.filter((w) => who && w.who !== who)];
    waiters.current = kept;
    gone.forEach((w) => w.done(false));
  };
  // Focus requests (Codex built-screen grade r8): each press (Show more, a tag, Clear filters) gets its own token, owned by
  // the control that made it. The person leaving that control (focus to anything else, or to nothing while it is still on
  // the page) revokes the token; new picks or leaving the page revoke a paging request too. The request is carried out in a
  // layout effect once its destination has committed, never on a timer.
  const focusOwner = useRef<{ token: object; from: Element; kind: FocusReq["kind"] } | null>(null);
  const [focusReq, setFocusReq] = useState<FocusReq | null>(null);
  const [rereading, setRereading] = useState(false);
  // Either read running, whatever the picks are now (both buttons say busy while either runs).
  const [pageReading, setPageReading] = useState(false);
  // What the paging button was when Read again started: it keeps that name and stays, disabled, until the read settles.
  const [pagingAtAgain, setPagingAtAgain] = useState<string | null>(null);
  const [again, setAgain] = useState<{ words: string; rev: number } | null>(null);
  const againSaid = again && again.rev >= state.rev && !pageReading && !rereading ? again.words : "";
  // A press may move focus only if the control pressed holds focus (a pointer press that did not focus it moves nothing).
  const takeFocusToken = (from: Element, kind: FocusReq["kind"]): object | null => {
    if (typeof document === "undefined" || document.activeElement !== from) { focusOwner.current = null; return null; }
    const token = {};
    focusOwner.current = { token, from, kind };
    return token;
  };
  const askFocus = (req: Omit<FocusReq, "token" | "sel" | "at">, token: object | null, pressAt: string, pressSel: string) => {
    if (token && focusOwner.current?.token === token) setFocusReq({ ...req, token, sel: pressSel, at: pressAt });
  };
  // Any navigation ends a paging press's claim on focus at once (a tag or Clear filters waits for its own navigation).
  useLayoutEffect(() => { if (focusOwner.current && focusOwner.current.kind !== "field") focusOwner.current = null; }, [at]);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const elsewhere = (t: EventTarget | null) => { const o = focusOwner.current; if (o && t !== o.from && !(t instanceof Node && o.from.contains(t))) focusOwner.current = null; };
    const into = (e: FocusEvent) => elsewhere(e.target);
    const press = (e: PointerEvent) => elsewhere(e.target);
    // Focus going to nothing while the control is still on the page means the person left it.
    // Focus going to nothing while the control is still on the page means the person left it. Chrome also fires this while
    // it removes a focused control (still connected at that moment), so it is decided once the removal is done; a press or
    // focus anywhere else is caught above at once.
    const out = (e: FocusEvent) => {
      const o = focusOwner.current;
      if (!o || e.target !== o.from || e.relatedTarget) return;
      queueMicrotask(() => { if (focusOwner.current === o && o.from.isConnected && document.activeElement !== o.from) focusOwner.current = null; });
    };
    document.addEventListener("focusin", into);
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("focusout", out);
    return () => { document.removeEventListener("focusin", into); document.removeEventListener("pointerdown", press, true); document.removeEventListener("focusout", out); };
  }, []);
  const endRun = () => {
    pickRun.current += 1; batch.current = null; cancelWaits("page");
    if (focusOwner.current && focusOwner.current.kind !== "field") focusOwner.current = null;
  };
  useLayoutEffect(() => {
    shownRev.current = state.rev;
    const ready = waiters.current.filter((w) => state.rev >= w.rev);
    waiters.current = waiters.current.filter((w) => state.rev < w.rev);
    ready.forEach((w) => w.done(true));
  }, [state.rev]);
  // New picks (a click or the address) end a press at commit and start a fresh paging record, so going back to earlier picks
  // never brings back a cancelled read; leaving the page ends it too. A field focus request made with the picks survives.
  useLayoutEffect(() => {
    endRun();
    setPg(freshPaging(selKey));
    return endRun;
  }, [selKey]);
  useLayoutEffect(() => {
    if (!focusReq) return;
    const o = focusOwner.current;
    if (!o || o.token !== focusReq.token) { setFocusReq(null); return; }
    // A tag or Clear filters waits for the one navigation it made: still at its own location, it waits; the first
    // navigation after it runs it only if it brought the picks it asked for. A paging request is dropped by any navigation.
    const navigated = at !== focusReq.at;
    if (focusReq.kind === "field" && !navigated) return; // its own navigation has not committed yet
    const ours = focusReq.kind === "field" ? navFocusId === focusReq.id && focusReq.sel === selKey : !navigated && focusReq.sel === selKey;
    if (!ours) { focusOwner.current = null; setFocusReq(null); return; }
    let el: HTMLElement | null = null;
    if (focusReq.kind === "button") el = moreBtn.current;
    else if (focusReq.kind === "again") el = againLine.current;
    else if (focusReq.kind === "line") el = moreLine.current;
    else if (focusReq.kind === "card") {
      const first = visibleRef.current.find((it) => !focusReq.before?.has(it.key));
      el = first ? listRef.current?.querySelector<HTMLElement>(`[data-ida-needs-row="${CSS.escape(first.key)}"]`) ?? null : null;
    } else {
      const r = fieldRefs.current;
      const order = focusReq.key === "held" ? ["held"] : [focusReq.key ?? "product", "product", "type", "from", "fx", "held"];
      el = order.map((k) => r[k]).find((e) => e && e.offsetParent !== null) ?? showingLine.current;
    }
    // The destination may have gone (a superseded result, a button that left): the status line is always there.
    if (!el || !el.isConnected) el = showingLine.current;
    focusOwner.current = null;
    setFocusReq(null);
    el?.focus();
  }, [focusReq, selKey, at, navFocusId, visible, paging.said, paging.failed, againSaid]);
  const revOnScreen = (rev: number, who: "page" | "again" = "page") => new Promise<boolean>((done) => {
    if (!mounted.current) { done(false); return; }
    if (shownRev.current >= rev) { done(true); return; }
    waiters.current.push({ rev, who, done });
  });
  // Leaving the page ends every wait, and nothing waits or writes after it (Codex built-screen grade r15).
  const mounted = useRef(true);
  useLayoutEffect(() => { mounted.current = true; return () => { mounted.current = false; cancelWaits(); }; }, []);
  const more = async (from: Element) => {
    if (pageBusy.current || againBusy.current) return; // one read at a time: Show more waits for Read again and the other way
    const key = selKey;
    const run = pickRun.current;
    const live = () => run === pickRun.current && key === latestKey.current;
    // A write from a cancelled press is dropped (its run is over), so it can never land on a later record.
    const write = (patch: Partial<Paging>) => { if (live()) setPaging(key, patch); };
    const token = takeFocusToken(from, "button");
    const pressAt = atRef.current;
    const before = new Set(visibleRef.current.map((it) => it.key));
    // A batch that failed earlier continues only if the list has not changed since (Try again finishes the same 20).
    if (batch.current?.failedRev !== undefined && batch.current.failedRev < shownRev.current) batch.current = null;
    if (!batch.current) batch.current = { start: visible.length, target: visible.length + MORE_STEP };
    const { target } = batch.current;
    write({ limit: target, said: "", failed: false });
    let outcome: NeedsPageResult = "end";
    let lastRev = shownRev.current; // the list revision this press's words will describe
    pageBusy.current = true;
    setPageReading(true);
    try {
    if (shownRef.current.length < target && canReadMore) {
      write({ reading: true });
      outcome = "read";
      while (shownRef.current.length < target) {
        if (!live()) return;
        const read = await needs.showMore();
        if (!live()) return;
        outcome = read.outcome;
        lastRev = read.rev;
        if (outcome === "failed") break; // a failed read publishes nothing: nothing to wait for
        if (outcome === "busy") { await new Promise((r) => setTimeout(r, 150)); continue; }
        if (!(await revOnScreen(read.rev)) || !live()) return; // the page this read left is on screen before counting
        if (outcome === "end") break;
      }
      write({ reading: false });
    }
    } finally { pageBusy.current = false; if (mounted.current) setPageReading(false); write({ reading: false }); }
    if (!live()) return;
    if (outcome === "failed") {
      if (batch.current) batch.current.failedRev = lastRev;
      write({ failed: true, said: "Could not read more. Press Try again.", rev: lastRev });
      askFocus({ kind: "button" }, token, pressAt, key);
      return;
    }
    batch.current = null;
    // New cards are the ones on screen now that were not on screen at this press (a retry compares with its own press).
    const added = shownRef.current.slice(0, target).some((it) => !before.has(it.key));
    if (!added) {
      const unread = failuresRef.current.length > 0; // the failures committed after this press's last read
      write({ said: unread ? "No more matches found in what could be read." : narrowed ? "No more matches: every item has been read." : "Every item has been read.", rev: lastRev });
      askFocus({ kind: "line" }, token, pressAt, key);
    } else askFocus({ kind: "card", before }, token, pressAt, key);
  };
  const reading = paging.reading;
  // Read again (Codex built-screen grade r13): any source that failed, on first load or later, can be read again from here;
  // the picks stay, and the result is said once the list it brought is on screen.
  const readAgain = async (from: Element) => {
    if (againBusy.current || pageBusy.current) return;
    againBusy.current = true;
    const token = takeFocusToken(from, "again");
    setRereading(true); setAgain(null);
    setPagingAtAgain(moreBtn.current?.isConnected ? pagingIdle : null);
    try {
      const r = await needs.readAgain();
      if (!mounted.current) return;
      // It reads every source, so new picks do not cancel it; only leaving the page does.
      if (!(await revOnScreen(r.rev, "again")) || !mounted.current) return;
      // The chat cards read again: a Show more failure from before is over, and so is its batch.
      if (!r.failures.includes(NEEDS_FAILED.chats)) { batch.current = null; setPaging(latestKey.current, { failed: false, said: "" }); }
      setAgain({ words: r.failures.length ? "Read again: a source still could not be read." : "Read again: every source was read.", rev: r.rev });
      // The button stays while a source still fails, and focus stays on it; when every source was read the button goes, and
      // focus follows to the result if this press still owns it.
      if (!r.failures.length && token && focusOwner.current?.token === token) setFocusReq({ kind: "again", token, sel: latestKey.current, at: atRef.current });
    } finally { againBusy.current = false; if (mounted.current) { setRereading(false); setPagingAtAgain(null); } }
  };
  // Paging words and a failed batch describe the list revision they came from; any later change to the list (a refresh, an
  // answer, a Read again) supersedes them for good, since the revision only goes up (Codex built-screen grade r17).
  const pagingCurrent = paging.rev >= state.rev; // (a press can name its read's revision a moment before the list commits it)
  const moreFailed = paging.failed && canReadMore && pagingCurrent;
  const moreSaid = pagingCurrent && !(paging.failed && !canReadMore) && !pageReading && !rereading ? paging.said : "";
  // One read state for every control: what is running, and the words for a control that has to wait for it.
  // The paging button's own name when nothing runs; while Read again runs it keeps the name it had then.
  const pagingIdle = moreFailed ? "Try again" : left > 0 && !canReadMore ? `Show more (${left} left)` : "Show more";
  const busyWords = pageReading || reading ? "Checking for more..." : rereading ? "Reading every source again..." : "";
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-ida-needs="page">
      {head && (
        <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3" data-chat-head>
          <h2 className="text-base font-bold text-slate-900">{NEEDS_LABEL}</h2>
          <span className="rounded-full px-2 py-px text-[11px] font-bold text-white" style={{ background: NEEDS_AMBER }} aria-label={needsCountLabel(state.counts.all, needsCountIsFloor(state))} data-ida-needs-count>{needsCountText(state.counts.all, needsCountIsFloor(state))}</span>
          <span className="flex-1" />
          <Link to={IDA_AGENTS_ROUTE} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-50" data-needs-agents-link>Agents</Link>
          <button type="button" onClick={onBack} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-50" data-ida-back-to-chat>{backLabel}</button>
        </div>
      )}
      <div ref={listRef} className={`min-h-0 flex-1 space-y-2.5 overflow-y-auto ${head ? "px-4 py-3" : "rounded-xl border border-slate-200 bg-white px-4 py-3"}`}>
        {head && <p className="text-xs text-slate-600">{HOME_TEAM ? NEEDS_INTRO_HOME_TEAM : NEEDS_INTRO}</p>}
        {/* Nothing waiting and nothing picked: no filters to show, the empty line says it (clicked 13 Dec 2026). */}
        {(state.items.length > 0 || narrowed || total > 0) && <NeedsFilterBar sel={sel} facets={facets} items={state.items} unreadChats={unreadChats} pick={pick} fieldRefs={fieldRefs} incomplete={state.failures.length > 0} loaded={state.loaded} />}
        {narrowed && (
          <div className="flex flex-wrap gap-1.5" data-ida-needs-tags>
            {picked.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-label={`Remove ${p.label}`}
                onClick={(e) => focusAfter(p.key, e.currentTarget, (id) => pick(p.key === "held" ? { held: false } : { [p.key]: "all" } as Partial<NeedsSel>, id))}
                className="min-h-[44px] rounded-full border border-slate-300 bg-violet-50 px-3 text-xs font-semibold text-violet-800 sm:min-h-[36px]"
                data-ida-needs-tag={p.key}
              >
                {p.label} ×
              </button>
            ))}
          </div>
        )}
        <p ref={showingLine} tabIndex={-1} className="rounded text-xs text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500" data-ida-needs-showing>
          <span role="status" aria-live="polite">{!state.loaded ? "Loading..." : total === 0 && !narrowed ? <span className="text-slate-500" data-ida-needs-empty>{state.failures.length ? "Nothing is waiting in what could be read." : NEEDS_EMPTY}</span> : state.loaded && (total > 0 || narrowed) ? needsShowingWords(sel, matches, visible.length, total, partial, busyWords ? "none" : moreFailed ? "Try again" : "Show more", state.failures.length > 0) + (!busyWords && !narrowed && left === 0 && canReadMore ? (moreFailed ? " Try again reads the rest." : " Show more reads the rest.") : "") : ""}{state.loaded && busyWords ? ` ${busyWords}` : ""}</span>{" "}
          {narrowed && (
            <button type="button" onClick={(e) => focusAfter("product", e.currentTarget, (id) => writeSel(NO_SEL, id))} className="min-h-[44px] font-semibold underline sm:min-h-0" data-ida-needs-clear>Clear filters</button>
          )}
        </p>
        {answeredGone(state).map((a) => <Said key={a.key} words={a} />)}
        {state.failures.map((f) => <p key={f} className={`rounded px-3 py-1.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">{f}</p>)}
        {(state.failures.length > 0 || rereading) && (
          <button type="button" aria-disabled={rereading || pageReading} onClick={(e) => { void readAgain(e.currentTarget); }} className={`${BTN} min-h-[44px] self-start sm:min-h-0`} data-ida-needs-read-again>
            {rereading ? "Reading again..." : pageReading ? "Read again (Show more is running)" : "Read again"}
          </button>
        )}
        {againSaid && <p ref={againLine} tabIndex={-1} className="rounded text-xs text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500" role="status" data-ida-needs-again-said>{againSaid}</p>}
        {visible.map((it) => (
          <div key={it.key} tabIndex={-1} data-ida-needs-row={it.key} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl">
            <NeedsCard item={it} needs={needs} onOpenChat={onOpenChat} />
          </div>
        ))}
        {moreSaid && <p ref={moreLine} tabIndex={-1} className="rounded text-xs text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500" role="status" data-ida-needs-more-said>{moreSaid}</p>}
        {(reading || pageReading || (rereading && pagingAtAgain) || left > 0 || canReadMore) && (
          <button ref={moreBtn} type="button" aria-disabled={reading || pageReading || rereading} onClick={(e) => { void more(e.currentTarget); }} className={`${BTN} min-h-[44px] self-start sm:min-h-0`} style={{ color: IDA_ACCENT, borderColor: IDA_ACCENT }} data-ida-needs-more>
            {reading || pageReading ? "Loading..." : rereading ? `${pagingAtAgain ?? pagingIdle} · Read again is running` : pagingIdle}
          </button>
        )}
      </div>
    </div>
  );
}

/** The amber count (the bubble, the panel's switch, the full chat's left column and the phone's tab). */
export function NeedsBadge({ n, floor = false, className = "" }: { n: number; floor?: boolean; className?: string }) {
  if (!n && !floor) return null;
  return (
    <span className={`inline-grid min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold leading-[18px] text-white ${className}`} style={{ background: NEEDS_AMBER }} aria-label={needsCountLabel(n, floor)} title={floor ? needsCountLabel(n, floor) : undefined} data-ida-needs-badge>
      {needsCountText(n, floor)}
    </span>
  );
}

/** A waiting count as shown: "10", or "10+" when a source could not be read (the count is a floor; Codex r11-r12). PURE. */
export const needsCountText = (n: number, floor = false): string => (floor ? `${n}+` : `${n}`);
/** The same count in words for screen readers and hover. PURE. */
export const needsCountLabel = (n: number, floor = false): string =>
  floor ? `${n} or more waiting for your OK: a source could not be read` : `${n} waiting for your OK`;
/** Whether the waiting count is only a floor (a source could not be read). PURE. */
export const needsCountIsFloor = (state: { failures: readonly string[] }): boolean => state.failures.length > 0;
