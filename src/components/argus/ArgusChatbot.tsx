// ArgusChatbot - Ask IDA, the chat bubble at the bottom right of every page
// (v2: MOCKUP_IDA_CHAT_2026-11-16, built 16 Nov 2026; v1: the approved mockup
// walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html, 11 Nov 2026; until then "Ask ARGUS":
// Brandon, 21 Oct 2026, "it's literally on your screen, it's the bottom right chat bubble").
//
//   The bubble  the dark pill with IDA's node and "Ask IDA", and an amber count of
//               everything waiting for the owner's OK (Needs you, question 3). One
//               press opens the bigger panel straight away (question 1); it steps
//               aside while the panel is open. The small chat (380 x 600) stays as
//               the first step only for a person who turned on askIda.smallChatFirst
//               (Settings > IDA > How IDA works for you): the parity table's one drop
//               (row 6) needs Brandon's yes. There a second press closes it, as before.
//   The sizes   lib/askIda.ts chatSize: closed, small or panel. The chat
//               (AskArgusPanel) is rendered in the page's row (components/AppShell.tsx),
//               so the docked panel narrows the page instead of covering it. Open full
//               chat goes to the chat page, where the bubble and the panel step aside:
//               the page IS the chat.
//   Phone       no floating bubble: the tab bar's Ask IDA tab opens the chat as the
//               whole screen and carries the same count (announceNeedsCount).
//
// The chat is loaded the first time the bubble is opened, and stays mounted
// (hidden when closed) so a chat survives moving between pages. Needs you is read
// once for the page load (lib/idaNeedsYou.ts), so the count is there before.
//
// It steps aside while a builder or a modal owns the screen (D-172: the builder's bar has
// the one door to the AI; builder/builderOpen.ts publishes the fact and this
// is a real subscription), and data-app-chrome keeps it off a printed
// statement (walk row S2). It sits in the corner the page keeps clear, so it never
// covers a list or a button.
import { Suspense, lazy, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { builderIsOpen, builderIsOpenOnServer, subscribeBuilderOpen } from "../../builder/builderOpen";
import { announceAskArgusOpen, announceNeedsCount, onAskArgusOpen } from "../../lib/askArgusOpen";
import { modalIsOpen, modalIsOpenOnServer, subscribeModalOpen } from "../../lib/modalOpen";
import { ASK_IDA_ROUTE, ASK_IDA_TITLE, chatSize, isChatPage, notePage, type ChatSize } from "../../lib/askIda";
import { IDA_DARK, IdaOrb } from "../ida/IdaParts";
import { NeedsBadge } from "../ida/IdaNeedsYou";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { usePreference } from "../../prefs/preferencesContext";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { useAskArgusChats } from "../../hooks/useAskArgusChats";
import { useIdaNeedsYou } from "../../hooks/useIdaNeedsYou";
import type { FullView } from "./AskArgusPanel";

const AskArgusPanel = lazy(() => import("./AskArgusPanel"));

const serverSize = (): ChatSize => "closed";

/** What one press of the bubble opens: the bigger panel, or the small chat for a person who asked for it. */
export function bubbleOpens(smallChatFirst: boolean): ChatSize {
  return smallChatFirst ? "small" : "panel";
}

export function ArgusChatbot() {
  const builderOpen = useSyncExternalStore(subscribeBuilderOpen, builderIsOpen, builderIsOpenOnServer);
  // 9 Nov 2026: the bubble covered a modal's footer (Finish setup's Save & Continue). It
  // steps aside while a modal is open; a chat already open stays (lib/modalOpen.ts).
  const modalOpen = useSyncExternalStore(subscribeModalOpen, modalIsOpen, modalIsOpenOnServer);
  const size = useSyncExternalStore(chatSize.subscribe, chatSize.get, serverSize);
  const location = useLocation();
  const navigate = useNavigate();
  const onChatPage = isChatPage(location.pathname);
  const { isPhone, navMode } = useBreakpoint();
  const [opened, setOpened] = useState(false);
  // The person's switch (question 1's drop, kept until Brandon says yes): the small chat first.
  const { value: smallChatFirst } = usePreference("askIda.smallChatFirst");
  const opens = bubbleOpens(smallChatFirst === true);
  // Needs you: everything waiting for the owner's OK, for the count (the panel and the full chat read the same list).
  const businessId = useEffectiveTenantId();
  const { session, snap } = useAskArgusChats(businessId);
  const chats = useCallback(() => session.get().state.chats, [session]);
  const needs = useIdaNeedsYou(businessId, chats, snap.loaded);
  const waiting = needs.state.counts.all;
  useEffect(() => { announceNeedsCount(waiting); }, [waiting]);
  // On a phone the tab bar's Ask tab opens the chat (IDA apps, 11 Nov 2026), so the floating
  // bubble is not drawn over the page there; the tab is lit while the chat is open.
  const phoneBar = navMode === "sheet";
  useEffect(() => { announceAskArgusOpen(size !== "closed"); }, [size]);
  // Opened from a screen (a phone stop's "Or ask IDA to change it", lib/askArgusOpen.ts), on a new chat.
  const [newChatAsk, setNewChatAsk] = useState(0);
  // The first message of that new chat, when the screen that opened it sent one ("Plan my social media").
  const [newChatText, setNewChatText] = useState<string | null>(null);
  useEffect(() => onAskArgusOpen((o) => {
    setOpened(true);
    if (chatSize.get() === "closed") chatSize.set(opens);
    if (o.newChat) { setNewChatText(o.ask && o.ask.trim() ? o.ask.trim() : null); setNewChatAsk((n) => n + 1); }
  }), [opens]);
  // The full page's Panel goes back to the page you were on.
  useEffect(() => { notePage(`${location.pathname}${location.search}`); }, [location.pathname, location.search]);
  // On the full chat page the chat is the page: the small chat and the panel close.
  useEffect(() => { if (onChatPage) chatSize.set("closed"); }, [onChatPage]);

  if (builderOpen) return null;
  // The bubble steps aside while the panel is open; it stays under the small chat (it closes it); a phone's whole-screen chat has its own Close.
  const showBubble = (size === "closed" || (size === "small" && !isPhone)) && !modalOpen && !onChatPage;
  const fullPage = (view: FullView = "chats") => { chatSize.set("closed"); navigate(`${ASK_IDA_ROUTE}?view=${view}`); };
  const label = waiting ? `${ASK_IDA_TITLE}, ${waiting} waiting for your OK` : ASK_IDA_TITLE;
  return (
    <>
      {showBubble && !phoneBar && (
        <button
          type="button"
          onClick={() => { setOpened(true); chatSize.set(size === "closed" ? opens : "closed"); }}
          aria-label={size === "small" ? "Close Ask IDA" : `Open ${label}`}
          aria-expanded={size !== "closed"}
          title="Ask IDA: where things are, how they work, and work done for you"
          data-app-chrome
          data-ask-argus-bubble
          data-tour="ask-argus-bubble"
          className="fixed bottom-[calc(1.25rem+var(--iadm-tabbar-h,0px))] right-5 z-[9000] flex min-h-[44px] min-w-[44px] items-center justify-center gap-2.5 rounded-full py-2 pl-2 pr-2 text-sm font-bold text-white shadow-[0_10px_28px_rgba(15,22,48,0.35)] transition-shadow hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 md:pr-[18px]"
          style={{ background: IDA_DARK }}
        >
          <IdaOrb size={30} glow />
          <span className="hidden md:inline">{ASK_IDA_TITLE}</span>
          <NeedsBadge n={waiting} />
        </button>
      )}
      {/* Mounted once opened, or once a size is set elsewhere (the full page's Panel goes back with the chat docked). */}
      {(opened || size !== "closed") && !onChatPage && (
        <Suspense fallback={null}>
          <AskArgusPanel size={size} onSize={(s) => chatSize.set(s)} onFullPage={fullPage} newChatAsk={newChatAsk} newChatText={newChatText} needs={needs} />
        </Suspense>
      )}
    </>
  );
}

export default ArgusChatbot;
