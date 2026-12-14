// useIdaWork - what "How IDA did this" shows for the chat that is open (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16
// question 4): the full chat's right column and the phone's Show work screen read it.
//
//   routing   Where this went (lib/idaRouting.ts, as before)
//   looked    What IDA looked at (lib/idaWork.ts chatLookedAt / lookedAtOfSources) and how many web pages
//   usage     What this chat used (lib/idaWork.ts chatUsage / keptChatUsage)
//   rules     Rules IDA followed: the kinds the chat touched, with the business's rules (GET
//             /argus/do/permissions, read once per page load, and only when the chat touched a rule)
//   month     this month's use so far ("18%"), from the same balance the usage line under the box reads
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useCredits } from "./useCredits";
import { useProductAccess } from "./useProductAccess";
import type { ArgusDoApi, PermissionRule } from "../lib/argusDo";
import type { DoState } from "../lib/argusDoStore";
import type { ChatMessage } from "../lib/askArgus";
import { chatRouting, homeRouting, keptChatRouting, type ChatRouting, type RoutedEntry } from "../lib/idaRouting";
import { HOME_TEAM } from "../config/featureFlags";
import {
  answersHow, chatLookedAt, chatUsage, keptChatUsage, kindsOfTurns, lookedAtOfSources, overOfTurns, rulesFollowed,
  type AnswerHow, type ChatUsage, type LookedItem, type RuleLine,
} from "../lib/idaWork";
import { usedPercent, type CreditBalance, type UsagePlanAnswer } from "../lib/usagePlan";

export interface IdaWorkView {
  routing: ChatRouting | null;
  looked: LookedItem[];
  web: number;
  usage: ChatUsage;
  rules: RuleLine[];
  month: string | null;
  /** Each answer: which IDA and model, the tools that ran (ok or failed), the work it started. */
  answers: AnswerHow[];
}

let RULES: Promise<PermissionRule[] | null> | null = null;
/** Tests only. */
export function forgetIdaWorkRules(): void { RULES = null; }

export function useIdaWork({ doChat, doState, kept, api, show }: {
  /** The open chat is an IDA-does-it chat (its turns are in doState). */
  doChat: boolean;
  doState: DoState;
  /** A chat whose messages are kept in the chats document. */
  kept: readonly ChatMessage[];
  api: ArgusDoApi & { ready?: boolean };
  /** The column (or the Show work screen) is on screen: only then are the rules and the month read. */
  show: boolean;
}): IdaWorkView {
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const credits = useCredits();
  const [rules, setRules] = useState<PermissionRule[] | null>(null);
  const [balance, setBalance] = useState<CreditBalance | null>(null);

  const kinds = useMemo(() => (doChat ? kindsOfTurns(doState.entries) : []), [doChat, doState.entries]);

  useEffect(() => {
    if (!show || !kinds.length || api.ready === false) return;
    let gone = false;
    if (!RULES) RULES = api.rules().catch(() => null);
    void RULES.then((r) => { if (!gone) setRules(r); });
    return () => { gone = true; };
  }, [show, kinds.length, api]);

  useEffect(() => {
    if (!show || !credits.ready) return;
    let gone = false;
    credits.balance().then((b) => { if (!gone) setBalance(b); }).catch(() => undefined);
    return () => { gone = true; };
  }, [show, credits]);

  return useMemo(() => {
    const chatRoutes = doChat
      ? chatRouting(doState.entries as RoutedEntry[], doState.answered, doState.cards)
      : keptChatRouting(kept);
    // New Home (HOME_TEAM, build step 3): what the chat made opens in Home > Work / Plan (lib/idaRouting homeRouting).
    const routing = HOME_TEAM ? homeRouting(chatRoutes) : chatRoutes;
    const keptSources = kept.flatMap((m) => m.sources || []);
    const looked = doChat ? chatLookedAt(doState.entries) : lookedAtOfSources(keptSources);
    const usage = doChat ? chatUsage(doState.entries, doState.usage) : keptChatUsage(kept);
    const pct = usedPercent(balance, (payload?.usage_plan || null) as UsagePlanAnswer | null);
    return {
      routing,
      looked: looked.filter((l) => !l.web),
      web: keptSources.filter((s) => s.kind === "web").length,
      usage,
      rules: rulesFollowed(kinds, rules, doChat ? overOfTurns(doState.entries) : {}),
      month: pct === null ? null : `${pct}%`,
      answers: doChat ? answersHow(doState.entries) : [],
    };
  }, [doChat, doState, kept, kinds, rules, balance, payload]);
}
