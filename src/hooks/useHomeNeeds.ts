import { useCallback } from "react";
import { useEffectiveTenantId } from "../lib/tenantContext";
import { useAskArgusChats } from "./useAskArgusChats";
import { useIdaNeedsYou } from "./useIdaNeedsYou";

export function useHomeNeeds() {
  const businessId = useEffectiveTenantId();
  const { session, snap } = useAskArgusChats(businessId);
  const chatsNow = useCallback(() => session.get().state.chats, [session]);
  return useIdaNeedsYou(businessId, chatsNow, snap.loaded);
}
