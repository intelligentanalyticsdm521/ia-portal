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
  getArionContentPlan, patchArionContentPlanItem, postArionAgentSetupRead, postArionContentPlanPropose, postArionContentPlanWrite, postArionPlannedDraftImage,
  getArionSocialWeek, postArionSocialWeekApprove, postArionSocialWeekSkip,
} from '../lib/arionApi';
import { readWeek } from '../lib/socialHub';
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
  const propose = useCallback(async (roleKey: string, month: string) => {
    const body = await postArionContentPlanPropose({ ...(await arion()), roleKey, month });
    return { items: normalizePlanItems(body, roleKey), timeZone: planTimeZone(body) };
  }, [arion]);
  const plan = useCallback(async (roleKey: string, month: string) => {
    const body = await getArionContentPlan({ ...(await arion()), month, roleKey });
    return { items: normalizePlanItems(body, roleKey), timeZone: planTimeZone(body) };
  }, [arion]);
  const patchItem = useCallback(
    async (itemId: string, patch: { topic?: string; keyword?: string; planned_at?: string; remove?: boolean }) =>
      patchArionContentPlanItem({ ...(await arion()), itemId, patch }),
    [arion],
  );
  const write = useCallback(async (itemIds: string[]) => postArionContentPlanWrite({ ...(await arion()), itemIds }), [arion]);
  const makeImage = useCallback(async (outputId: string) => postArionPlannedDraftImage({ ...(await arion()), outputId }), [arion]);
  // Social Hub > Drafts (IDA runs your social media, 16 Nov 2026).
  const socialWeek = useCallback(async (start?: string | null) => readWeek(await getArionSocialWeek({ ...(await arion()), start })), [arion]);
  const approveWeek = useCallback(async (start?: string | null, outputIds?: string[]) => postArionSocialWeekApprove({ ...(await arion()), start, outputIds }), [arion]);
  const skipDraft = useCallback(async (outputId: string) => postArionSocialWeekSkip({ ...(await arion()), outputId }), [arion]);

  const ready = !!activeTenantId && !!PLATFORM_API_BASE && !!ARION_API_BASE;
  return useMemo(
    () => ({ ready, knowledge, savePlaybook, decide, questions, confirm, timeZone, readSetup, propose, plan, patchItem, write, makeImage, socialWeek, approveWeek, skipDraft }),
    [ready, knowledge, savePlaybook, decide, questions, confirm, timeZone, readSetup, propose, plan, patchItem, write, makeImage, socialWeek, approveWeek, skipDraft],
  );
}

export type { SetupQuestion };
