// ArgusChatbot - Ask ARGUS, the chat bubble at the bottom right of every page.
//
// Brandon, 21 Oct 2026: "ask argus is not a freaking nav menu it's literally on
// your screen, it's the bottom right chat bubble". Clicking it opens the Ask
// ARGUS panel in place, over the page (AskArgusPanel), without navigating: free
// answers to "how do I / where is" and the business's own setup, from our help
// index and its data, never a model. The menu page is ARGUS AI
// (pages/argus/AskArgusPage.tsx), the AI assistant that uses the business's AI usage.
//
// The panel is loaded the first time the bubble is opened, and stays mounted
// (hidden when closed) so a chat survives moving between pages.
//
// It steps aside while a builder or a modal owns the screen (D-172: the builder's bar has
// the one door to the AI; builder/builderOpen.ts publishes the fact and this
// is a real subscription), and data-app-chrome keeps it off a printed
// statement (walk row S2).
import { Suspense, lazy, useEffect, useState, useSyncExternalStore } from "react";
import { MessageSquare } from "lucide-react";
import { builderIsOpen, builderIsOpenOnServer, subscribeBuilderOpen } from "../../builder/builderOpen";
import { productColor } from "../../config/productTheme";
import { announceAskArgusOpen, onAskArgusOpen } from "../../lib/askArgusOpen";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { modalIsOpen, modalIsOpenOnServer, subscribeModalOpen } from "../../lib/modalOpen";

const AskArgusPanel = lazy(() => import("./AskArgusPanel"));

export function ArgusChatbot() {
  const builderOpen = useSyncExternalStore(subscribeBuilderOpen, builderIsOpen, builderIsOpenOnServer);
  // 9 Nov 2026: the bubble covered a modal's footer (Finish setup's Save & Continue). It
  // steps aside while a modal is open; a chat already open stays (lib/modalOpen.ts).
  const modalOpen = useSyncExternalStore(subscribeModalOpen, modalIsOpen, modalIsOpenOnServer);
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  // On a phone the tab bar's Ask tab opens the chat (IDA apps, 11 Nov 2026), so the floating
  // bubble is not drawn over the page there.
  const { navMode } = useBreakpoint();
  const phoneBar = navMode === "sheet";
  useEffect(() => { announceAskArgusOpen(open); }, [open]);
  // Opened from a screen (a phone stop's "Or ask ARGUS to change it", lib/askArgusOpen.ts), on a new chat.
  const [newChatAsk, setNewChatAsk] = useState(0);
  useEffect(() => onAskArgusOpen((o) => {
    setOpened(true);
    setOpen(true);
    if (o.newChat) setNewChatAsk((n) => n + 1);
  }), []);

  if (builderOpen) return null;
  return (
    <>
      {!open && !modalOpen && !phoneBar && (
        <button
          type="button"
          onClick={() => { setOpened(true); setOpen(true); }}
          aria-label="Open Ask ARGUS"
          title="Ask ARGUS: where things are and how they work, free"
          data-app-chrome
          data-ask-argus-bubble
          data-tour="ask-argus-bubble"
          className="fixed bottom-[calc(1.25rem+var(--iadm-tabbar-h,0px))] right-5 z-[9000] flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-shadow hover:shadow-xl"
          style={{ background: productColor("argus") }}
        >
          <MessageSquare className="h-4 w-4" />
          <span className="hidden md:inline">Ask ARGUS</span>
        </button>
      )}
      {opened && (
        <Suspense fallback={null}>
          <AskArgusPanel open={open} onClose={() => setOpen(false)} newChatAsk={newChatAsk} />
        </Suspense>
      )}
    </>
  );
}

export default ArgusChatbot;
