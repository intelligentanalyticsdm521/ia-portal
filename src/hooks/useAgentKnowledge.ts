// useAgentKnowledge — the calls behind Set up ARION, a role's Playbook and
// Learnings, and Plan next month (scope SCOPE_AGENT_KNOWLEDGE_AND_LEARNING
// 2026-10-26 §3.3). platform-api holds the knowledge (§3.1); arion-api reads
// the owner's document and plans the month (§3.2). Each call answers the
// normalised shape from lib/agentKnowledge.ts, so the screens never read an
// envelope. Memoised (convention_data_fetching): a screen that lists it in an
// effect's deps reads once.
import { useCallback, useMemo } from 'react';
import { useAccessToken } from '../auth/useAccessToken';
import { useAppState } from '../app/AppState';
import {
  getAgentSetupQuestions, getBusinessProfile, getRoleKnowledge, postAgentSetupConfirm, postKnowledgeDecision, putRolePlaybook,
} from '../lib/platformApi';
import {
  getArionContentPlan, patchArionContentPlanItem, postArionAgentSetupRead, postArionContentPlanPropose, postArionContentPlanWrite, postArionContentPlanPiece, postArionPlannedDraftImage,
  getArionSocialWeek, postArionSocialWeekApprove, postArionSocialWeekSkip, getArionSocialStyle,
  postArionContentPlanAnswers, getArionTakeTopics, postArionTakeTopicsOffer, postArionTakeTopicsPick, postArionDraftApprove,
} from '../lib/arionApi';
import { readPlanNotes, readEarlyNote, readPieceAnswer, readPlanStatus, readTakeTopics, writeAnswerWords } from "../lib/contentPlanChat";
import { readWeek, readPostStyle } from '../lib/socialHub';
import {
  normalizeConfirmAnswer, normalizeKnowledge, normalizePlanItems, normalizeProposal, normalizeQuestions, planTimeZone,
  type SetupQuestion,
} from '../lib/agentKnowledge';

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || '';
const ARION_API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string) || '';

export function useAgentKnowledge() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const params = useCallback(async (baseUrl: string) => {
    const t = await getToken();
    return { baseUrl, bearerToken: t.accessToken, tenantId: activeTenantId as string };
  }, [activeTenantId, getToken]);
  const platform = useCallback(() => params(PLATFORM_API_BASE), [params]);
  const arion = useCallback(() => params(ARION_API_BASE), [params]);

  const knowledge = useCallback(async (role: string) => normalizeKnowledge(await getRoleKnowledge({ ...(await platform()), role })), [platform]);
  const savePlaybook = useCallback(async (role: string, bodyMd: string) => putRolePlaybook({ ...(await platform()), role, bodyMd }), [platform]);
  const decide = useCallback(
    async (role: string, documentId: string, which: 'approve' | 'reject') => postKnowledgeDecision({ ...(await platform()), role, documentId, which }),
    [platform],
  );
  /** The setup questions of an agent, or of one of its roles (platform-api ?role=). */
  const questions = useCallback(
    async (agentKey: string, role?: string | null) => normalizeQuestions(await getAgentSetupQuestions({ ...(await platform()), agentKey, role })),
    [platform],
  );
  const confirm = useCallback(
    async (agentKey: string, body: unknown, label?: (k: string) => string) =>
      normalizeConfirmAnswer(await postAgentSetupConfirm({ ...(await platform()), agentKey, body }), label),
    [platform],
  );
  /** The business's own time zone (Your business), or null when it is not set or can't be read. */
  const timeZone = useCallback(async () => {
    try {
      return (await getBusinessProfile(await platform())).profile?.timeZone || null;
    } catch {
      return null;
    }
  }, [platform]);

  const readSetup = useCallback(
    async (input: { text: string; filename?: string | null; answers?: Array<{ key: string; question: string; answer: string }> | null }) =>
      normalizeProposal(await postArionAgentSetupRead({ ...(await arion()), ...input })),
    [arion],
  );
  const propose = useCallback(async (roleKey: string, month: string, opts?: { replace?: boolean }) => {
    const body = await postArionContentPlanPropose({ ...(await arion()), roleKey, month, replace: opts?.replace === true });
    return { items: normalizePlanItems(body, roleKey), timeZone: planTimeZone(body), notes: readPlanNotes(body) };
  }, [arion]);
  // planning: what ARION is planning for the month now (a run from Ask IDA joins, never plans twice).
  // notes: what ARION said when it planned the month, kept with it (D-ARION-PLAN-NOTES-HIDDEN, arion migration 191).
  const plan = useCallback(async (roleKey: string, month: string, opts?: { withDrafts?: boolean }) => {
    const body = await getArionContentPlan({ ...(await arion()), month, roleKey, withDrafts: opts?.withDrafts === true });
    return { items: normalizePlanItems(body, roleKey), timeZone: planTimeZone(body), planning: readPlanStatus(body), earlyNote: readEarlyNote(body), notes: readPlanNotes(body) };
  }, [arion]);
  // Ask IDA's chat (D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026): the answers, the Take topics and the yes on a draft.
  // keep (ask-ida-pass2-1208): an answer given in the chat is saved, never sent; only the card's Send sends.
  const answer = useCallback(async (itemId: string, answers: Array<string | null>, notes: string | null = null, keep = false) => postArionContentPlanAnswers({ ...(await arion()), itemId, answers, notes, keep }), [arion]);
  const takeTopics = useCallback(async (month: string) => readTakeTopics(await getArionTakeTopics({ ...(await arion()), month })), [arion]);
  const offerTakeTopics = useCallback(async (month: string) => readTakeTopics(await postArionTakeTopicsOffer({ ...(await arion()), month })), [arion]);
  const pickTakeTopics = useCallback(async (month: string, picks: number[]) => {
    const body = await postArionTakeTopicsPick({ ...(await arion()), month, picks });
    return { items: normalizePlanItems(body, 'arion.blog') };
  }, [arion]);
  const approveDraft = useCallback(async (outputId: string) => postArionDraftApprove({ ...(await arion()), outputId }), [arion]);
  const patchItem = useCallback(
    async (itemId: string, patch: { topic?: string; keyword?: string; planned_at?: string; remove?: boolean }) =>
      patchArionContentPlanItem({ ...(await arion()), itemId, patch }),
    [arion],
  );
  const write = useCallback(async (itemIds: string[], opts?: { asked?: boolean }) => writeAnswerWords(await postArionContentPlanWrite({ ...(await arion()), itemIds, asked: opts?.asked === true })), [arion]);
  // ONE blog piece on the owner's topic (ask-ida-owner-words-1208): the new row's id and whether ARION started it.
  const piece = useCallback(async (topic: string, ownerInput: boolean, write = true, plannedAt: string | null = null, place = true, social?: { role: "arion.social"; channels: string[] }) => readPieceAnswer(await postArionContentPlanPiece({ ...(await arion()), topic, ownerInput, write, plannedAt, ...(place ? {} : { place: false }), ...(social || {}) })), [arion]);
  const makeImage = useCallback(async (outputId: string) => postArionPlannedDraftImage({ ...(await arion()), outputId }), [arion]);
  // Social Hub > Drafts (IDA runs your social media, 16 Nov 2026).
  const socialWeek = useCallback(async (start?: string | null) => readWeek(await getArionSocialWeek({ ...(await arion()), start })), [arion]);
  // Social Hub > Plan: the post style (7 Dec 2026). Null when it could not be read (the line is then left out).
  const socialStyle = useCallback(async () => readPostStyle(await getArionSocialStyle({ ...(await arion()) })), [arion]);
  const approveWeek = useCallback(async (start?: string | null, outputIds?: string[]) => postArionSocialWeekApprove({ ...(await arion()), start, outputIds }), [arion]);
  const skipDraft = useCallback(async (outputId: string) => postArionSocialWeekSkip({ ...(await arion()), outputId }), [arion]);

  const ready = !!activeTenantId && !!PLATFORM_API_BASE && !!ARION_API_BASE;
  return useMemo(
    () => ({ ready, knowledge, savePlaybook, decide, questions, confirm, timeZone, readSetup, propose, plan, patchItem, write, piece, makeImage, socialWeek, socialStyle, approveWeek, skipDraft, answer, takeTopics, offerTakeTopics, pickTakeTopics, approveDraft }),
    [ready, knowledge, savePlaybook, decide, questions, confirm, timeZone, readSetup, propose, plan, patchItem, write, piece, makeImage, socialWeek, socialStyle, approveWeek, skipDraft, answer, takeTopics, offerTakeTopics, pickTakeTopics, approveDraft],
  );
}

export type { SetupQuestion };
