// AskArgusButton - a context-aware door into ARGUS -> ARGUS AI (scope
// SCOPE_PLATFORM_AGENTS_2026-10-15 section 2.6; agents phase B): "Ask about this
// post" on Social Studio, "Ask about this month" on an Insights report, "Draft a
// reply" on an inquiry. It opens a new chat with the thing already in it.
//
// The thing travels in the router's state (lib/askArgus.ts CONTEXT_STATE_KEY),
// never in the address: an inquiry's words are a customer's. Outside a router
// (a report rendered on its own, a printed page) the button is not drawn.
// data-app-chrome: it is part of the app around the page, so a printed report
// does not carry it.
import { useInRouterContext, useNavigate } from "react-router-dom";
import { MessageSquare } from "lucide-react";
import { ARGUS_AI_ROUTE, CONTEXT_STATE_KEY, ENTRY_LABEL, toContext, type ChatContext } from "../../lib/askArgus";

interface Props {
  context: ChatContext;
  className?: string;
}

function Door({ context, className }: Props) {
  const navigate = useNavigate();
  const ctx = toContext(context);
  if (!ctx) return null;
  return (
    <button
      type="button"
      data-app-chrome
      data-ask-argus={ctx.kind}
      onClick={() => navigate(ARGUS_AI_ROUTE, { state: { [CONTEXT_STATE_KEY]: ctx } })}
      className={className || "inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"}
    >
      <MessageSquare className="h-3 w-3" />{ENTRY_LABEL[ctx.kind]}
    </button>
  );
}

export function AskArgusButton(props: Props) {
  return useInRouterContext() ? <Door {...props} /> : null;
}

export default AskArgusButton;
