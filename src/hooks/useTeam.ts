// useTeam — the plumbing for ARGUS → Agents (scope SCOPE_PLATFORM_AGENTS
// 2026-10-15 §2.5; contract ARGUS employees phase 1 §C.1, §F), kept out of the
// screens.
//
//   useTeamApi()   platform-api /me/team: the agents, one agent and its roles,
//                  every role, the switched-on roles, one role's change, its notes.
//   useArionTeam() arion-api: ARION's waiting items, runs, the
//                  founder's knobs, what it learned about your writing, and the
//                  one POST every ARION button goes through.
//   useJobWriter() one PUT /me/team/jobs/:key with its sentence: the green
//                  notice when it worked, the refusal in the row when it did not.
//
// Every returned object is memoised (stable identity), so a screen that lists
// it in an effect's deps fetches once per page, not once per render
// (convention_data_fetching).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAccessToken } from '../auth/useAccessToken';
import { useAppState } from '../app/AppState';
import {
  getTeam, getTeamEmployee, getTeamJobs, getTeamJobsOn, putTeamJob, getTeamJobChanges, getRoleChanges, postRoleUndo,
  getArgusChats, putArgusChats, getArgusStorage, getProjectDocuments, postProjectDocument, deleteProjectDocument,
} from '../lib/platformApi';
import type { AskArgusState, ChatStoreApi } from '../lib/askArgus';
import { useConfirmAutomatic } from '../components/ida/AutomaticWarning';
import { AUTOMATIC_WORDS, jobGoesAutomatic } from '../lib/automaticWarning';
import {
  getArionAgentActivity, getArionAgentRuns, getArionAgentSettings, putArionAgentSettings,
  getArionLearnedVoice, postArionTeam, patchArionTeam,
} from '../lib/arionApi';
import {
  jobWriteWords, sameRole, statusOfError, teamKeysFor, teamLoadWords, teamRefusal,
  type AgentKey, type JobMode, type JobView,
} from '../lib/team';

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || '';
const ARION_API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string) || '';

function useCallParams(baseUrl: string) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const params = useCallback(async () => {
    const t = await getToken();
    return { baseUrl, bearerToken: t.accessToken, tenantId: activeTenantId as string };
  }, [baseUrl, activeTenantId, getToken]);
  return { params, ready: !!activeTenantId && !!baseUrl };
}

export function useTeamApi() {
  const { params, ready } = useCallParams(PLATFORM_API_BASE);
  // GET /me/team: the only answer that says whether the product is owned and who is on the team.
  const list = useCallback(async () => getTeam(await params()), [params]);
  const employee = useCallback(async (employeeKey: string) => getTeamEmployee({ ...(await params()), employeeKey }), [params]);
  const jobsOn = useCallback(async () => getTeamJobsOn(await params()), [params]);
  /** GET /me/team/jobs: every role with its switch on the team row, on or off (the Overview's on/off counts). */
  const jobs = useCallback(async () => getTeamJobs(await params()), [params]);
  const putJob = useCallback(
    async (jobKey: string, patch: { enabled?: boolean; mode?: JobMode; vars?: Record<string, unknown>; locked_vars?: string[] }) =>
      putTeamJob({ ...(await params()), jobKey, patch }),
    [params],
  );
  const changes = useCallback(async (jobKey: string) => getTeamJobChanges({ ...(await params()), jobKey }), [params]);
  /** Phase B: a role's changes with their undo, and its locked settings (lib/roleCard.ts). */
  const roleChanges = useCallback(async (jobKey: string) => getRoleChanges({ ...(await params()), role: jobKey, jobKey }), [params]);
  /** Undo one change at its address (lib/roleCard.ts undoPathFor); answers the role's new view. */
  const undo = useCallback(async (path: string) => postRoleUndo({ ...(await params()), path }), [params]);
  return useMemo(
    () => ({ ready, list, employee, jobs, jobsOn, putJob, changes, roleChanges, undo }),
    [ready, list, employee, jobs, jobsOn, putJob, changes, roleChanges, undo],
  );
}

/**
 * Ask ARGUS's chat store for one business (platform-api GET / PUT
 * /me/argus/chats), keyed by the business on screen (view-as included), as
 * lib/askArgus.ts firstLoad and createChatSaver call it.
 */
export function useArgusChatsApi(businessId: string | null): ChatStoreApi & { ready: boolean } {
  const { getToken } = useAccessToken();
  return useMemo(() => {
    const params = async () => {
      if (!PLATFORM_API_BASE || !businessId) throw new Error('The chat store has no address.');
      const t = await getToken();
      return { baseUrl: PLATFORM_API_BASE, bearerToken: t.accessToken, tenantId: businessId };
    };
    return {
      ready: !!businessId,
      load: async () => getArgusChats(await params()),
      save: async (state: AskArgusState, version: number) => putArgusChats({ ...(await params()), state, version }),
    };
  }, [businessId, getToken]);
}

/**
 * ARGUS AI's project documents for one business (platform-api /me/argus/storage
 * and /me/argus/projects/:projectId/documents), with the same sign-in and
 * business as useArgusChatsApi. Answers are returned as sent; lib/askArgus.ts
 * normalizeDocuments / normalizeAdded / usageOf read them.
 */
export function useArgusDocumentsApi(businessId: string | null) {
  const { getToken } = useAccessToken();
  return useMemo(() => {
    const params = async () => {
      if (!PLATFORM_API_BASE || !businessId) throw new Error('The documents store has no address.');
      const t = await getToken();
      return { baseUrl: PLATFORM_API_BASE, bearerToken: t.accessToken, tenantId: businessId };
    };
    return {
      ready: !!businessId && !!PLATFORM_API_BASE,
      storage: async () => getArgusStorage(await params()),
      list: async (projectId: string) => getProjectDocuments({ ...(await params()), projectId }),
      add: async (projectId: string, file: { filename: string; contentBase64: string; contentType: string }) =>
        postProjectDocument({ ...(await params()), projectId, ...file }),
      remove: async (projectId: string, documentId: string) => deleteProjectDocument({ ...(await params()), projectId, documentId }),
    };
  }, [businessId, getToken]);
}

export type ArgusDocumentsApi = ReturnType<typeof useArgusDocumentsApi>;

export function useArionTeam() {
  const { params, ready } = useCallParams(ARION_API_BASE);
  // arionApi does NOT strip the { data } envelope: every read here returns `.data`.
  const waiting = useCallback(async () => {
    const r = await getArionAgentActivity({ ...(await params()), waiting: true });
    return [...(r.data?.rows || []), ...(r.data?.escalated || [])];
  }, [params]);
  /** Recent rows, decided ones included (Home > Work > Done, the team's work history). */
  const history = useCallback(async () => (await getArionAgentActivity({ ...(await params()), limit: 50 })).data?.rows || [], [params]);
  const runs = useCallback(async () => (await getArionAgentRuns({ ...(await params()), limit: 50 })).data, [params]);
  const settings = useCallback(async () => (await getArionAgentSettings(await params())).data, [params]);
  const putSettings = useCallback(
    async (patch: Record<string, unknown>) => (await putArionAgentSettings({ ...(await params()), patch })).data,
    [params],
  );
  const voice = useCallback(async () => getArionLearnedVoice(await params()), [params]);
  const post = useCallback(
    async (path: string, body?: unknown) => postArionTeam({ ...(await params()), path, body }),
    [params],
  );
  /** The owner's edit to a draft, from its builder (lib/draftPreview.ts arionEditPath). */
  const patch = useCallback(
    async (path: string, body: unknown) => patchArionTeam({ ...(await params()), path, body }),
    [params],
  );
  return useMemo(
    () => ({ ready, waiting, history, runs, settings, putSettings, voice, post, patch }),
    [ready, waiting, history, runs, settings, putSettings, voice, post, patch],
  );
}

export type JobWriteResult = { ok: true; job: JobView; words: string } | { ok: false; words: string };

/**
 * One job write. The server is the only judge: the screen sends the change,
 * and shows the JobView the server answers with — never an optimistic guess,
 * because a refused switch-on that LOOKED on is the lie this page exists to end.
 */
export function useJobWriter() {
  const team = useTeamApi();
  const confirmAutomatic = useConfirmAutomatic();
  const [busy, setBusy] = useState<string | null>(null);
  const write = useCallback(
    async (job: Pick<JobView, 'job_key' | 'display_name'> & Partial<Pick<JobView, 'enabled' | 'mode'>>, patch: { enabled?: boolean; mode?: JobMode; vars?: Record<string, unknown> }): Promise<JobWriteResult> => {
      // Ask me first -> Automatic (or switching on a job that runs automatic): IDA's warning first
      // (Brandon, 16 Nov 2026; lib/automaticWarning.ts). Keep reviewing changes nothing.
      if (jobGoesAutomatic(job, patch)) {
        const yes = await confirmAutomatic({ what: job.display_name || 'This job', kind: 'job', id: job.job_key });
        if (!yes) return { ok: false, words: AUTOMATIC_WORDS.kept };
      }
      setBusy(job.job_key);
      try {
        const next = await team.putJob(job.job_key, patch);
        // The sentence follows what the server answered, not what was asked.
        return { ok: true, job: next, words: jobWriteWords(job.display_name, patch, next) };
      } catch (err) {
        return { ok: false, words: teamRefusal(err) };
      } finally {
        setBusy(null);
      }
    },
    [team, confirmAutomatic],
  );
  return useMemo(() => ({ busy, write, ready: team.ready }), [busy, write, team.ready]);
}

/**
 * One role's row, for a page that shows that role's switch where the work
 * lives (Settings → The Responder; ARION → My Business → Reviews). Read once
 * per page. The role is matched by role, so the old job key and the new role
 * key find the same row, and the agent is asked by its new key, then its old
 * one (lib/team.ts teamKeysFor) until the 15 Oct rename reaches the server.
 * No job and no error means still loading; an error means we could not read
 * it, and the page shows no switch rather than a guessed one.
 */
export function useTeamJob(agent: AgentKey, jobKey: string) {
  const team = useTeamApi();
  const [job, setJob] = useState<JobView | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!team.ready) return;
    let cancelled = false;
    setError(null);
    (async () => {
      for (const key of teamKeysFor(agent)) {
        try {
          const r = await team.employee(key);
          const j = (r.jobs || []).find((x) => sameRole(x.job_key, jobKey)) || null;
          if (j) return j;
        } catch (err) {
          // A key the server doesn't know answers 404: try the next. Anything else is said.
          if (statusOfError(err) !== 404) throw err;
        }
      }
      return null;
    })()
      .then((j) => {
        if (cancelled) return;
        if (j) setJob(j);
        else setError("We couldn't find this role on your agents' list just now.");
      })
      .catch((err) => { if (!cancelled) setError(`We couldn't load this switch. ${teamLoadWords(err)}`); });
    return () => { cancelled = true; };
  }, [team, agent, jobKey]);
  return { job, setJob, error };
}
