// hooks/useHomeNeeds.ts - Home's Needs your OK: the same list Ask IDA's Needs you shows (useIdaNeedsYou), for the
// business being viewed, with its chats read from the Ask IDA chat session. Rewritten by Claude 12 Dec 2026.
import { useCallback } from "react";
import { useEffectiveTenantId } from "../lib/tenantContext";
import { useAskArgusChats } from "./useAskArgusChats";
import { useIdaNeedsYou } from "./useIdaNeedsYou";

export function useHomeNeeds() {
  const businessId = useEffectiveTenantId();
  const { session, snap } = useAskArgusChats(businessId);
  // Read the chats at the moment the list asks, not when Home first drew.
  const currentChats = useCallback(() => session.get().state.chats, [session]);
  return useIdaNeedsYou(businessId, currentChats, snap.loaded);
}
