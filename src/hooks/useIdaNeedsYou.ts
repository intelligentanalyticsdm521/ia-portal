// useIdaNeedsYou - Ask IDA's Needs you for React (lib/idaNeedsYou.ts is the list and its store).
//
// One list per business for the page load: the bubble's amber count, the bigger panel, the full chat and
// the phone all read it. The first one mounted reads it; opening the list reads it again when the last
// read is a minute old (refresh); every answer given here reads it again. No polling.
//
// Each answer goes through the route the item's own page uses:
//   a chat's card     POST /argus/do/permissions/:id (through the chat's own conversation when that chat
//                     is already open on this page, so the chat shows the answer and what IDA did next)
//   a send-day card   POST /me/flows/:id/approvals/:approvalId/approve|decline (Automations & Integrations > Workflows)
//   a decision step   POST /me/flows/:id/runs/:runId/decide
//   a held chat step  POST /argus/workflows/runs/:runId/approve|skip (LUMEN)
// An agent's draft is reviewed and approved on its role's Needs you (Review), never here.
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useSparkApi } from "./useSparkApi";
import { useOliverApi } from "./useOliverApi";
import { useArionTeam } from "./useTeam";
import { useFlowsApi } from "./useFlows";
import { useArgusDoApi, useArgusDoEnabled } from "./useArgusDo";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import { runDecisionWords } from "../lib/flowsApi";
import { flowNeedsYou, valueWords, type FlowRef } from "../lib/flowDefinition";
import { CHAT_WF, type NeedsYouItem as ChatWorkflowItem } from "../lib/chatWorkflows";
import { WAITING_PATHS, mergeNeedsYou, sourceResult, statusOfError, type NeedsSource } from "../lib/team";
import type { AgentActivityPayload, AgentActivityRow } from "../components/agents/types";
import { answeredWords, type Part, type PermissionChoice, type WaitingCard, type WaitingPage } from "../lib/argusDo";
import { OWNER_ANSWER_EVENT, storeForConversation } from "../lib/argusDoStore";
import { needsStoreFor, type ChatLike, type NeedsItem, type NeedsPageRead, type NeedsPageResult, type NeedsReaders, type NeedsState, type WeekNeeds } from "../lib/idaNeedsYou";
import { useAgentKnowledge } from "./useAgentKnowledge";
import { useProductAccess } from "./useProductAccess";
import { approvable } from "../lib/socialHub";
import type { SchedulePicked } from "../lib/argusDo";
import { readBatch, type Batch } from "../lib/handoffBatches";
import { businessDayIso } from "../lib/businessDates";

/** How old a read may be before opening the list reads it again. */
export const NEEDS_FRESH_MS = 60_000;

/** The "Done." line IDA wrote after an answer, if any. */
function nextWords(parts: readonly Part[]): string | null {
  const done = parts.find((p) => p.type === "done");
  if (done && done.type === "done") return done.summary;
  const refused = parts.find((p) => p.type === "refused");
  if (refused && refused.type === "refused") return refused.text;
  // A card answered with words only (the owner's Decline, the consultant's Take it back; 17 Nov 2026).
  const text = parts.find((p) => p.type === "text");
  return text && text.type === "text" ? text.text : null;
}

export interface IdaNeeds {
  state: NeedsState;
  /** Read again when the last read is older than maxAgeMs (default a minute: opening the bubble); 0 = read now (pressing Needs you). */
  refresh: (maxAgeMs?: number) => void;
  /** Read every source again now (Read again after a source failed): the revision it left and how many still failed. */
  readAgain: () => Promise<{ rev: number; failed: number }>;
  /** A chat's card: Allow once, Always, No, or a change (sent as No with the words); pick = the owner's day and time on a switch-on card. */
  answer: (item: NeedsItem, choice: PermissionChoice, change?: string | null, pick?: SchedulePicked) => void;
  /** A week of social drafts: Approve the week (IDA runs your social media, question 8). */
  approveWeek: (item: NeedsItem) => void;
  /** A send-day card: Send them / Don't send. */
  decideApproval: (item: NeedsItem, d: "approve" | "decline") => void;
  /** A run held at an agent's decision step: Approve / Skip. */
  decideRun: (item: NeedsItem, d: "approve" | "skip") => void;
  /** A website chat step held for the owner: Send it now / Don't send. */
  decideHeld: (item: NeedsItem, d: "approve" | "skip") => void;
  /** Show more: the next page of chats' cards, added to the list in place. */
  showMore: () => Promise<NeedsPageRead>;
  /** A hand-off batch: Not now (it comes back tomorrow; the drafts stay in their places). */
  batchNotNow: (item: NeedsItem) => void;
}

/**
 * `chats` reads the chats document (a waiting card names the chat it was asked in); `chatsReady` says it has
 * been read, so the first read of the list waits for it.
 */
export function useIdaNeedsYou(businessId: string | null, chats: () => readonly ChatLike[], chatsReady = true): IdaNeeds {
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const arion = useArionTeam();
  const flows = useFlowsApi();
  const doApi = useArgusDoApi();
  const doOn = useArgusDoEnabled(businessId);
  // IDA runs your social media (question 8): next week's social drafts, for a business with ARION.
  const knowledgeApi = useAgentKnowledge();
  const { isLockedOnRail } = useProductAccess();
  const arionOpen = isLockedOnRail("arion") !== true;
  const store = useMemo(() => needsStoreFor(businessId), [businessId]);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const ready = !!businessId && spark.ready && oliver.ready && arion.ready && doOn !== null && chatsReady;

  const readers = useMemo<NeedsReaders>(() => ({
    // IDA off for this business (17 Nov 2026): a consultant's IDA may still have sent its owner a card, and LUMEN
    // answers the list with those alone (the owner's door). A server that refuses (403) or has no list (404): none.
    waiting: doOn === false ? async (): Promise<WaitingPage> => {
      try { const p = await doApi.waitingPage(); return { ...p, cards: p.cards.filter((c) => c.owner === true) }; }
      catch (err) { if ([403, 404].includes(statusOfError(err) ?? 0)) return { cards: [], total: 0, next: null }; throw err; }
    } : doOn === true ? async (): Promise<WaitingCard[] | WaitingPage> => {
      try {
        // The newest page and the TRUE total (the badge); Show more reads the next page (9 Dec 2026: 50 of 105 were out of sight).
        return await doApi.waitingPage();
      } catch (err) {
        // An older LUMEN without the list: the summary's waiting cards (no chat named).
        if (statusOfError(err) !== 404) throw err;
        const s = await doApi.summary(businessDayIso());
        return s.waiting.map((request) => ({ id: request.id, conversationId: null, createdAt: null, product: null, kind: request.kind, request }));
      }
    } : null,
    waitingMore: doOn === null ? null : async (cursor: string): Promise<WaitingPage> => doApi.waitingPage(cursor),
    agents: async () => {
      const list: NeedsSource[] = ["arion", "spark", "oliver"];
      const fetchOne = async (s: NeedsSource): Promise<AgentActivityRow[]> => {
        if (s === "arion") return arion.waiting();
        if (s === "spark") return (await spark.get<{ data: AgentActivityPayload }>(WAITING_PATHS.spark)).data?.rows || [];
        return (await oliver.get<AgentActivityPayload>(WAITING_PATHS.oliver))?.rows || [];
      };
      const settled = await Promise.allSettled(list.map(fetchOne));
      const merged = mergeNeedsYou(list.map((s, i) => sourceResult(s, settled[i])));
      return { rows: merged.rows, failures: merged.failures.map((f) => f.words) };
    },
    flows: flows.ready ? async () => {
      const all = await flows.list(null);
      const reads = await Promise.allSettled(all.map(async (f) => {
        const ref: FlowRef = { flow_id: f.flow_id, name: f.name, tags: f.tags };
        const [approvals, heldRuns] = await Promise.all([flows.approvals(f.flow_id), flows.runs(f.flow_id, { status: "held", limit: 50 })]);
        return { flow: ref, approvals, heldRuns };
      }));
      const ok = reads.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      return { items: flowNeedsYou(ok, (k) => (k ? valueWords(k.split(".").pop() || k) : "A step")), failed: reads.length - ok.length };
    } : null,
    chatWorkflows: async (): Promise<ChatWorkflowItem[]> => {
      try {
        return (await spark.get<{ data: ChatWorkflowItem[] }>(CHAT_WF.needsYou))?.data || [];
      } catch (err) {
        // A business without SPARK has no website chat: nothing waits there.
        if (statusOfError(err) === 403) return [];
        throw err;
      }
    },
    socialWeek: arionOpen && knowledgeApi.ready ? async (): Promise<WeekNeeds | null> => {
      const w = await knowledgeApi.socialWeek();
      const waiting = approvable(w);
      return { start: w.start, label: w.label, countsWords: w.countsWords, usageWords: w.usageWords, ids: waiting.map((d) => d.outputId!).filter(Boolean), titles: waiting.map((d) => d.title || "") };
    } : null,
    // AI hand-off batches (16 Nov 2026): one card per batch from the person's own AI app, an import or our seeding.
    // A LUMEN without the batches (404) or a sign-in that can't read them (403): none.
    handoff: async (): Promise<Batch[]> => {
      try {
        const out = await spark.get<{ data?: { batches?: unknown[] } }>("/api/v1/drafts/batches?waiting=1");
        return (out?.data?.batches || []).map(readBatch).filter((x): x is Batch => !!x);
      } catch (err) {
        if ([403, 404].includes(statusOfError(err) ?? 0)) return [];
        throw err;
      }
    },
    chats,
  }), [doOn, doApi, arion, spark, oliver, flows, chats, arionOpen, knowledgeApi]);

  useEffect(() => {
    if (!ready) return;
    void store.load(readers, Number.POSITIVE_INFINITY);
  }, [ready, store, readers]);

  const showMore = useCallback(async (): Promise<NeedsPageRead> => {
    const outcome: NeedsPageResult = ready ? await store.loadMore(readers) : "end";
    return { outcome, rev: store.get().rev };
  }, [ready, store, readers]);
  const refresh = useCallback((maxAgeMs: number = NEEDS_FRESH_MS) => { if (ready) void store.load(readers, maxAgeMs); }, [ready, store, readers]);
  const readAgain = useCallback(async () => {
    if (ready) await store.load(readers, 0);
    const st = store.get();
    return { rev: st.rev, failed: st.failures.length };
  }, [ready, store, readers]);

  // An owner's answer reached a consultant's chat on this page: the list reads again, so the answered item leaves it.
  useEffect(() => {
    if (!ready || typeof window === "undefined") return;
    const onAnswer = () => { void store.load(readers, 0); };
    window.addEventListener(OWNER_ANSWER_EVENT, onAnswer);
    return () => window.removeEventListener(OWNER_ANSWER_EVENT, onAnswer);
  }, [ready, store, readers]);

  const answer = useCallback((item: NeedsItem, choice: PermissionChoice, change: string | null = null, pick?: SchedulePicked) => {
    if (item.action.kind !== "permission") return;
    const { request, conversationId } = item.action;
    void store.act(readers, item.key, async () => {
      const words = (change || "").trim() || null;
      const chat = conversationId ? storeForConversation(businessId, conversationId) : null;
      if (chat && chat.get().loaded) {
        // The chat is open on this page: answered through it, so the chat shows the answer too.
        await chat.answer(doApi, request.id, choice, words, pick);
        const s = chat.get();
        if (!s.answered[request.id]) {
          const note = [...s.entries].reverse().find((e) => e.from === "note");
          return { ok: false, words: note && note.from === "note" ? note.words : "That did not go through. Nothing was done." };
        }
        const last = [...s.entries].reverse().find((e) => e.from === "argus");
        const next = last && last.from === "argus" ? nextWords(last.parts) : null;
        return { ok: true, words: [answeredWords(choice, words, request.alwaysLabel, false, request.kind), next].filter(Boolean).join(" ") };
      }
      const out = await doApi.answer(request.id, choice, words || undefined, pick);
      // A card a consultant's IDA sent to the owner (or the consultant taking it back): what IDA did is the whole answer
      // (the owner's reason for a Decline is not "a change").
      if (item.action.kind === "permission" && (item.action.owner || item.action.waitingOn)) {
        return { ok: true, words: nextWords(out.turn.parts) || (choice === "no" ? "Declined. Nothing was done." : choice === "take_back" ? "Taken back. Nothing was sent." : "Approved.") };
      }
      // The chat's own conversation reads the answer back from the server when it is opened.
      return { ok: true, words: [answeredWords(choice, words, request.alwaysLabel, false, request.kind), nextWords(out.turn.parts)].filter(Boolean).join(" ") };
    });
  }, [store, readers, businessId, doApi]);

  const decideApproval = useCallback((item: NeedsItem, d: "approve" | "decline") => {
    if (item.action.kind !== "approval") return;
    const { flowId, approvalId } = item.action;
    void store.act(readers, item.key, async () => {
      try {
        await flows.decide(flowId, approvalId, d);
        return { ok: true, words: d === "approve" ? "Sent. They go out now." : "Not sent. Nothing goes out for that day." };
      } catch (err) { return { ok: false, words: `That did not work. ${apiErrorMessage(err)}` }; }
    });
  }, [store, readers, flows]);

  const decideRun = useCallback((item: NeedsItem, d: "approve" | "skip") => {
    if (item.action.kind !== "decision") return;
    const { flowId, runId } = item.action;
    const name = item.source.replace(/^Workflow "(.*)".*$/, "$1");
    void store.act(readers, item.key, async () => {
      try {
        const a = await flows.decideRun(flowId, runId, d);
        return { ok: a.ok, words: runDecisionWords(a, name) };
      } catch (err) { return { ok: false, words: `That did not work. ${apiErrorMessage(err)}` }; }
    });
  }, [store, readers, flows]);

  const decideHeld = useCallback((item: NeedsItem, d: "approve" | "skip") => {
    if (item.action.kind !== "held") return;
    const { runId } = item.action;
    void store.act(readers, item.key, async () => {
      try {
        const r = await spark.post<{ words?: string; plain?: string }>(d === "approve" ? CHAT_WF.approve(runId) : CHAT_WF.skip(runId), {});
        return { ok: true, words: r?.words || r?.plain || (d === "approve" ? "Sent on its way." : "Not sent. The visitor's details stay on the lead.") };
      } catch (err) { return { ok: false, words: `That did not work. ${apiErrorMessage(err)}` }; }
    });
  }, [store, readers, spark]);

  const approveWeek = useCallback((item: NeedsItem) => {
    if (item.action.kind !== "week") return;
    const { start, outputIds } = item.action;
    void store.act(readers, item.key, async () => {
      try {
        const out = await knowledgeApi.approveWeek(start, outputIds) as { data?: { words?: string } } | null;
        return { ok: true, words: out?.data?.words || "Approved. Each post goes out at its planned time." };
      } catch (err) { return { ok: false, words: `That did not work. ${apiErrorMessage(err)}` }; }
    });
  }, [store, readers, knowledgeApi]);

  const batchNotNow = useCallback((item: NeedsItem) => {
    if (item.action.kind !== "batch") return;
    const { batchId } = item.action;
    void store.act(readers, item.key, async () => {
      try {
        const out = await spark.post<{ data?: { words?: string } }>(`/api/v1/drafts/batches/${encodeURIComponent(batchId)}/not-now`, {});
        return { ok: true, words: out?.data?.words || "OK. It comes back to Needs you tomorrow; the drafts stay in their places." };
      } catch (err) { return { ok: false, words: `That did not work. ${apiErrorMessage(err)}` }; }
    });
  }, [store, readers, spark]);

  return useMemo(() => ({ state, refresh, readAgain, showMore, answer, approveWeek, decideApproval, decideRun, decideHeld, batchNotNow }), [state, refresh, readAgain, showMore, answer, approveWeek, decideApproval, decideRun, decideHeld, batchNotNow]);
}
