// ArgusChatbot - the floating "Ask ARGUS" button, bottom right on every page.
//
// Agents phase B (scope SCOPE_PLATFORM_AGENTS_2026-10-15 sections 2.6-2.7): the
// one chat is a page now, ARGUS -> Ask ARGUS (pages/argus/AskArgusPage.tsx).
// This button opens it; it is no longer a chat of its own. The floating
// panel that was here (its rule-based answers, the guided tours, the "I'm
// stuck" ticket form and the alerts greeting) is DELETED: the answers, the
// tours and the ticket moved into the page as the first, free step of its
// routing (lib/askArgus.ts routeLocally; components/argus/TicketForm.tsx).
//
// It steps aside while a builder owns the screen (D-172: the builder's bar has
// the one door to the AI; builder/builderOpen.ts publishes the fact and this
// is a real subscription) and on the chat page itself.
import { useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageSquare } from "lucide-react";
import { builderIsOpen, builderIsOpenOnServer, subscribeBuilderOpen } from "../../builder/builderOpen";
import { productColor } from "../../config/productTheme";
import { ASK_ARGUS_ROUTE } from "../../lib/askArgus";

export function ArgusChatbot() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const builderOpen = useSyncExternalStore(subscribeBuilderOpen, builderIsOpen, builderIsOpenOnServer);
  const onChatPage = pathname.startsWith(ASK_ARGUS_ROUTE);

  if (builderOpen || onChatPage) return null;
  return (
    <button
      type="button"
      onClick={() => navigate(ASK_ARGUS_ROUTE)}
      aria-label="Open Ask ARGUS"
      title="Ask ARGUS"
      // data-app-chrome: the app around the page. A printed financial
      // statement must not carry a chat launcher (walk row S2).
      data-app-chrome
      className="fixed bottom-5 right-5 z-[9000] flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-shadow hover:shadow-xl"
      style={{ background: productColor("argus") }}
    >
      <MessageSquare className="h-4 w-4" />
      <span className="hidden md:inline">Ask ARGUS</span>
    </button>
  );
}

export default ArgusChatbot;
