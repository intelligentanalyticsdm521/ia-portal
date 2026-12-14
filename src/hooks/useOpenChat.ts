// useOpenChat - Home > Work > Needs your OK's "Open the chat": Ask IDA opens on the chat the card was asked in, as
// Ask IDA's own Needs you does (AskArgusPage openNeedChat); a card from no chat in the list stays put.
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAskArgusChats } from "./useAskArgusChats";
import { useEffectiveTenantId } from "../lib/tenantContext";
import { chatViewRoute } from "../lib/agentNav";
import type { NeedsItem } from "../lib/idaNeedsYou";

export function useOpenChat(): (item: NeedsItem) => void {
  const businessId = useEffectiveTenantId();
  const { session } = useAskArgusChats(businessId);
  const navigate = useNavigate();

  return useCallback((item: NeedsItem) => {
    if (item.action.kind !== "permission" || !item.action.chatId) return;
    const chatId = item.action.chatId;
    if (!session.get().state.chats.some(chat => chat.id === chatId)) return;
    session.setCurrent(chatId);
    navigate(chatViewRoute("chats"));
  }, [navigate, session]);
}
