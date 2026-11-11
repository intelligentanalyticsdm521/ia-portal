// ArgusChatbot - Ask IDA, the chat bubble at the bottom right of every page
// (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html, 11 Nov 2026;
// until then "Ask ARGUS": Brandon, 21 Oct 2026, "it's literally on your screen,
// it's the bottom right chat bubble").
//
//   The bubble  the dark pill with IDA's orb and "Ask IDA". It opens the small chat
//               above it (state A) and stays under it; a second press closes it.
//   The sizes   lib/askIda.ts chatSize: closed, small (A) or panel (B). The chat
//               (AskArgusPanel) is rendered in the page's row (components/AppShell.tsx),
//               so the docked panel narrows the page instead of covering it. Full
//               page goes to the chat page (state C), where the bubble and the panel
//               step aside: the page IS the chat.
//   Phone       the small chat and the panel are the whole screen.
//
// The chat is loaded the first time the bubble is opened, and stays mounted
// (hidden when closed) so a chat survives moving between pages.
//
// It steps aside while a builder or a modal owns the screen (D-172: the builder's bar has
// the one door to the AI; builder/builderOpen.ts publishes the fact and this
// is a real subscription), and data-app-chrome keeps it off a printed
// statement (walk row S2). It sits in the corner the page keeps clear, so it never
// covers a list or a button.
import { Suspense, lazy, useEffect, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { builderIsOpen, builderIsOpenOnServer, subscribeBuilderOpen } from "../../builder/builderOpen";
import { announceAskArgusOpen, onAskArgusOpen } from "../../lib/askArgusOpen";
import { modalIsOpen, modalIsOpenOnServer, subscribeModalOpen } from "../../lib/modalOpen";
import { ASK_IDA_ROUTE, ASK_IDA_TITLE, chatSize, isChatPage, notePage, type ChatSize } from "../../lib/askIda";
import { IDA_DARK, IdaOrb } from "../ida/IdaParts";
import { useBreakpoint } from "../../hooks/useBreakpoint";

const AskArgusPanel = lazy(() => import("./AskArgusPanel"));

const serverSize = (): ChatSize => "closed";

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
  // On a phone the tab bar's Ask tab opens the chat (IDA apps, 11 Nov 2026), so the floating
  // bubble is not drawn over the page there; the tab is lit while the chat is open.
  const phoneBar = navMode === "sheet";
  useEffect(() => { announceAskArgusOpen(size !== "closed"); }, [size]);
  // Opened from a screen (a phone stop's "Or ask IDA to change it", lib/askArgusOpen.ts), on a new chat.
  const [newChatAsk, setNewChatAsk] = useState(0);
  useEffect(() => onAskArgusOpen((o) => {
    setOpened(true);
    if (chatSize.get() === "closed") chatSize.set("small");
    if (o.newChat) setNewChatAsk((n) => n + 1);
  }), []);
  // The full page's Panel goes back to the page you were on.
  useEffect(() => { notePage(`${location.pathname}${location.search}`); }, [location.pathname, location.search]);
  // On the full chat page the chat is the page: the small chat and the panel close.
  useEffect(() => { if (onChatPage) chatSize.set("closed"); }, [onChatPage]);

  if (builderOpen) return null;
  // The bubble stays under the small chat (it closes it); the panel and a phone's whole-screen chat have their own Close.
  const showBubble = (size === "closed" || (size === "small" && !isPhone)) && !modalOpen && !onChatPage;
  const fullPage = () => { chatSize.set("closed"); navigate(`${ASK_IDA_ROUTE}?view=chats`); };
  return (
    <>
      {showBubble && !phoneBar && (
        <button
          type="button"
          onClick={() => { setOpened(true); chatSize.set(size === "small" ? "closed" : "small"); }}
          aria-label={size === "small" ? "Close Ask IDA" : "Open Ask IDA"}
          aria-expanded={size === "small"}
          title="Ask IDA: where things are, how they work, and work done for you"
          data-app-chrome
          data-ask-argus-bubble
          data-tour="ask-argus-bubble"
          className="fixed bottom-[calc(1.25rem+var(--iadm-tabbar-h,0px))] right-5 z-[9000] flex min-h-[44px] min-w-[44px] items-center justify-center gap-2.5 rounded-full py-2 pl-2 pr-2 text-sm font-bold text-white shadow-[0_10px_28px_rgba(15,22,48,0.35)] transition-shadow hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 md:pr-[18px]"
          style={{ background: IDA_DARK }}
        >
          <IdaOrb size={30} glow />
          <span className="hidden md:inline">{ASK_IDA_TITLE}</span>
        </button>
      )}
      {/* Mounted once opened, or once a size is set elsewhere (the full page's Panel goes back with the chat docked). */}
      {(opened || size !== "closed") && !onChatPage && (
        <Suspense fallback={null}>
          <AskArgusPanel size={size} onSize={(s) => chatSize.set(s)} onFullPage={fullPage} newChatAsk={newChatAsk} />
        </Suspense>
      )}
    </>
  );
}

export default ArgusChatbot;
