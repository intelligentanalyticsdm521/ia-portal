/**
 * arion/sites/stagingSetup.ts - Create staging in one click for a static
 * website (12 Nov 2026, Brandon: "The static sites are easy we can easily set
 * up and host the staging static files and then they can preview it").
 *
 * The six steps the owner sees, in order:
 *   copy     Copy your website into staging          } arion-api POST /staging/create
 *   address  Make the staging address (staging.<domain>)  } (lib/sitePublish/stagingHost.js);
 *   host     Connect staging to your hosting         } it answers each step
 *   https    Turn on HTTPS                           }
 *   publish  Publish the first staging version       the Portal compiles staging and publishes it
 *   share    Preview it and share the link           the address, Preview and Copy link
 *
 * A step that fails says so in plain words; nothing after it runs, and Retry
 * carries on (arion-api reuses what is already made). HTTPS is the one step
 * that may finish later: the staging address works without it, so the publish
 * still runs and Retry asks for HTTPS again. A WordPress website gets the copy
 * only, with the note that IA sets up its staging.
 *
 * PURE: no React. WebsiteStaging.tsx draws it (StagingSetupView.tsx).
 */
import { SiteOpsError, type PublishResult, type StagingCreateResult, type StagingServerStep } from './siteOpsApi';

export type SetupStepKey = 'copy' | 'address' | 'host' | 'https' | 'publish' | 'share';
export type SetupStepStatus = 'waiting' | 'working' | 'done' | 'failed' | 'not_started';
export interface SetupStep { key: SetupStepKey; label: string; status: SetupStepStatus; text: string }

export const SETUP_LABELS: Record<SetupStepKey, string> = {
  copy: 'Copy your website into staging',
  address: 'Make the staging address',
  host: 'Connect staging to your hosting',
  https: 'Turn on HTTPS',
  publish: 'Publish the first staging version',
  share: 'Preview it and share the link',
};

const ORDER: SetupStepKey[] = ['copy', 'address', 'host', 'https', 'publish', 'share'];

/** Before anything is asked: the first step working, the rest waiting. */
export function startingSteps(): SetupStep[] {
  return ORDER.map((key, i) => ({ key, label: SETUP_LABELS[key], status: i === 0 ? 'working' : 'waiting', text: '' }));
}

/** The server's steps over ours (its words win); steps it did not report keep theirs. */
export function withServerSteps(steps: SetupStep[], server: StagingServerStep[] | undefined): SetupStep[] {
  const byKey = new Map((server || []).map((s) => [s.key, s]));
  return steps.map((s) => {
    const r = byKey.get(s.key);
    return r ? { ...s, status: r.status, text: r.text } : s;
  });
}

const set = (steps: SetupStep[], key: SetupStepKey, status: SetupStepStatus, text = ''): SetupStep[] =>
  steps.map((s) => (s.key === key ? { ...s, status, text } : s));

export interface SetupOutcome {
  ok: boolean;
  steps: SetupStep[];
  /** The staging address to preview and share. */
  url: string | null;
  address: string | null;
  /** The plain error to show, when a step did not work. */
  error: string | null;
  /** What Retry runs again: the whole setup (it carries on) or only the publish. */
  retry: 'create' | 'publish' | null;
  /** A WordPress website: the copy is made and IA sets up its staging. */
  wordpressNote: string | null;
  /** The answer from Create staging (the status the page shows). */
  created: StagingCreateResult | null;
  /** HTTPS did not turn on yet; the rest worked. */
  httpsPending: boolean;
}

export interface SetupDeps {
  create: () => Promise<StagingCreateResult>;
  publish: () => Promise<PublishResult>;
  onSteps?: (steps: SetupStep[]) => void;
}

/** Publish the first staging version, then the address to share. */
export async function publishStep(steps0: SetupStep[], created: StagingCreateResult, deps: SetupDeps): Promise<SetupOutcome> {
  let steps = steps0;
  const show = (s: SetupStep[]) => { steps = s; deps.onSteps?.(s); };
  const url = created.host?.url || null;
  const address = created.host?.address || null;
  const httpsPending = steps.some((s) => s.key === 'https' && s.status === 'failed');
  show(set(steps, 'publish', 'working'));
  let r: PublishResult;
  try {
    r = await deps.publish();
  } catch (e) {
    show(set(set(steps, 'publish', 'failed', (e as Error).message), 'share', 'not_started'));
    return { ok: false, steps, url, address, error: `Staging is set up${address ? ` at ${address}` : ''}, but its first version did not publish: ${(e as Error).message}`, retry: 'publish', wordpressNote: null, created, httpsPending };
  }
  show(set(steps, 'publish', 'done', `Version ${r.version} is on staging (${r.uploaded} file${r.uploaded === 1 ? '' : 's'} sent). Search engines are told not to list it.`));
  show(set(steps, 'share', 'done', url ? `Your staging address is ${address || url}. Preview it, or copy the link for your client.` : 'Staging is published.'));
  return { ok: true, steps, url: r.url || url, address, error: null, retry: httpsPending ? 'create' : null, wordpressNote: null, created, httpsPending };
}

/** The one click: Create staging on arion-api, then the first publish. Never throws. */
export async function runStagingSetup(deps: SetupDeps): Promise<SetupOutcome> {
  let steps = startingSteps();
  const show = (s: SetupStep[]) => { steps = s; deps.onSteps?.(s); };
  show(steps);
  let created: StagingCreateResult;
  try {
    created = await deps.create();
  } catch (e) {
    const body = e instanceof SiteOpsError ? (e.body as { error?: { steps?: StagingServerStep[]; made?: string[] } } | null) : null;
    const server = body?.error?.steps;
    show(server?.length ? withServerSteps(steps, server).map((s) => (s.status === 'waiting' || s.status === 'working' ? { ...s, status: 'not_started' } : s)) : set(steps, 'copy', 'failed', (e as Error).message));
    return { ok: false, steps, url: null, address: null, error: (e as Error).message, retry: 'create', wordpressNote: null, created: null, httpsPending: false };
  }
  if (created.host?.kind === 'wordpress') {
    // WordPress websites are set up by IA (a separate scope covers them): the copy only, as before.
    show(withServerSteps(steps, created.steps).filter((s) => s.key === 'copy').map((s) => (s.status === 'working' ? { ...s, status: 'done' } : s)));
    return { ok: true, steps, url: created.host.url, address: created.host.address, error: null, retry: null, wordpressNote: created.note || created.host.note || 'Staging for WordPress websites is set up by IA.', created, httpsPending: false };
  }
  show(withServerSteps(steps, created.steps));
  return publishStep(steps, created, deps);
}
