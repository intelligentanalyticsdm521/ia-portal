// ArgusDoPanel - the Ask ARGUS bubble's panel when ARGUS can do work (mockup
// tabs 1 to 5: "Ask ARGUS / Ask anything, or ask me to do it" on the side of
// any page). AskArgusPanel draws this inside its own window only when GET
// /argus/do/enabled said yes; otherwise the panel is exactly as it was.
// The page behind stays: a link opens its page and the panel stays open over it.
import { MessageSquare, Plus, X } from "lucide-react";
import { productColor, textOnColor } from "../../../config/productTheme";
import { useArgusDoConversation } from "../../../hooks/useArgusDo";
import { DO_SUBTITLE, DO_TITLE, type ArgusDoApi } from "../../../lib/argusDo";
import { ArgusDoChat, type FreeHelp } from "./ArgusDoChat";

export function ArgusDoPanel({ businessId, api, free, onClose }: {
  businessId: string | null;
  api: ArgusDoApi & { ready?: boolean };
  free: FreeHelp;
  onClose: () => void;
}) {
  const { store, state } = useArgusDoConversation(businessId, api);
  const accent = productColor("argus");
  const fg = textOnColor(accent);
  return (
    <>
      <div className="flex items-start justify-between gap-2 px-4 py-3" style={{ background: accent, color: fg }} data-do-panel-head>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold"><MessageSquare className="h-4 w-4" aria-hidden />{DO_TITLE}</div>
          <div className="text-[11px] opacity-80">{DO_SUBTITLE}</div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => store.reset()}
            disabled={state.busy}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold hover:bg-black/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
            data-ask-argus-new
            data-tour="argus-do-new"
          >
            <Plus className="h-3 w-3" aria-hidden />New chat
          </button>
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-black/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" aria-label="Close Ask ARGUS"><X className="h-4 w-4" /></button>
        </div>
      </div>
      <ArgusDoChat variant="panel" businessId={businessId} api={api} free={free} onStepAside={onClose} />
    </>
  );
}

export default ArgusDoPanel;
