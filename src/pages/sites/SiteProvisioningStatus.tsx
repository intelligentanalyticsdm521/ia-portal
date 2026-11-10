/**
 * SiteProvisioningStatus — in-app status polling for an add-site job.
 * --------------------------------------------------------------------------
 * Routes: /app/sites/:siteId/provisioning
 *
 * The signup-time equivalent is ProvisioningStatus at /pricing/status. This
 * version uses the tenant-authenticated /arion/sites/:siteId/provisioning-status
 * endpoint so the user has to be logged in.
 *
 * Same 9-phase indicator, same 5-second poll cadence, same final success state.
 */

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { ArionApiError, getProvisioningStatus, type ProvisioningStatusResponse } from '../../lib/arionApi';
import { BRAND } from "../../config/brand";

type ProvisioningPhase =
  | 'queued'
  | 'dns_verifying'
  | 'dispatched'
  | 'started'
  | 'wp_login'
  | 'ai_builder_prompt'
  | 'ai_builder_confirm'
  | 'kodee_skip'
  | 'ai_builder_finalize'
  | 'plugin_deploy'
  | 'auto_redeem_trigger'
  | 'bootstrap_running'
  // V2 AI Website Builder phases (Astra dropped; Elementor page tree generated from AI)
  | 'installing_plugins'
  | 'generating_copy'
  | 'setting_brand_globals'
  | 'generating_images'
  | 'generating_pages'
  | 'publishing_pages'
  | 'finalizing_homepage'
  | 'applying_branding'
  | 'finishing_up'
  | 'sending_welcome'
  | 'ready'
  | 'ready_partial'
  | 'failed';

const PHASE_LABELS: Record<string, string> = {
  queued: 'Preparing your site',
  dns_verifying: 'Verifying domain',
  dispatched: 'Queued for build',
  started: 'Starting AI Builder',
  wp_login: 'Connecting to WordPress',
  ai_builder_prompt: 'Telling the AI about your business',
  ai_builder_confirm: 'Confirming site essentials',
  kodee_skip: 'Skipping optional questions',
  ai_builder_finalize: 'AI is generating your pages',
  plugin_deploy: 'Installing IA Plugin',
  auto_redeem_trigger: 'Linking your site',
  bootstrap_running: 'Configuring plugins and security',
  // V2 AI Website Builder
  installing_plugins: 'Installing your plugin suite',
  generating_copy: 'Writing your website copy',
  setting_brand_globals: 'Applying your brand colors and fonts',
  generating_images: 'Generating your site imagery',
  generating_pages: 'Designing your pages',
  publishing_pages: 'Publishing your pages',
  finalizing_homepage: 'Setting your homepage',
  applying_branding: 'Integrating your brand',
  finishing_up: 'Wrapping things up',
  sending_welcome: 'Sending your welcome email',
  ready: 'Site ready!',
  ready_partial: 'Site ready (with warnings)',
  failed: 'Something went wrong',
};

const VISIBLE_PHASES: ProvisioningPhase[] = [
  'queued', 'dns_verifying', 'started', 'wp_login',
  'ai_builder_prompt', 'ai_builder_finalize', 'plugin_deploy',
  'bootstrap_running', 'ready',
];

// V2 AI Website Builder phases collapse into the existing visible slots so the
// progress bar moves naturally. The active label above the bar still shows the
// precise V2 sub-step.
const V2_PHASE_TO_VISIBLE_SLOT: Partial<Record<ProvisioningPhase, ProvisioningPhase>> = {
  installing_plugins: 'plugin_deploy',
  generating_copy: 'ai_builder_finalize',
  setting_brand_globals: 'ai_builder_finalize',
  generating_images: 'ai_builder_finalize',
  generating_pages: 'ai_builder_finalize',
  publishing_pages: 'ai_builder_finalize',
  finalizing_homepage: 'ai_builder_finalize',
  applying_branding: 'bootstrap_running',
  finishing_up: 'bootstrap_running',
  sending_welcome: 'bootstrap_running',
};

export function SiteProvisioningStatus() {
  const apiBaseUrl = import.meta.env.VITE_ARION_API_BASE_URL as string;
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const { siteId } = useParams<{ siteId: string }>();

  const [status, setStatus] = useState<ProvisioningStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!siteId || !activeTenantId || !apiBaseUrl) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const token = await getToken();
        const data = await getProvisioningStatus({
          baseUrl: apiBaseUrl,
          bearerToken: token.accessToken,
          tenantId: activeTenantId!,
          siteId: siteId!,
        });
        if (cancelled) return;
        setStatus(data);
        setError(null);
        if (!['ready', 'ready_partial', 'failed'].includes(data.phase)) {
          timer = setTimeout(poll, 5000);
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof ArionApiError ? `Status check failed (${err.status})` : (err as Error).message;
        setError(msg);
        timer = setTimeout(poll, 10_000);
      }
    }
    poll();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const phase = (status?.phase || 'queued') as ProvisioningPhase;
  const isFinished = phase === 'ready' || phase === 'ready_partial';
  const isFailed = phase === 'failed';
  const phaseIdx = useMemo(() => {
    const mapped = V2_PHASE_TO_VISIBLE_SLOT[phase] ?? phase;
    return Math.max(0, VISIBLE_PHASES.findIndex((p) => p === mapped));
  }, [phase]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-4">
          <a href="/app/overview" className="text-sm text-gray-500 hover:text-gray-900">← Back to dashboard</a>
          <h1 className="text-xl font-bold text-gray-900 mt-1">Building your new site</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-12">
        {!isFinished && !isFailed && (
          <>
            <p className="text-gray-600 mb-8">This usually takes 3–5 minutes. You can navigate away — we'll email you when it's ready.</p>

            <div className="rounded-2xl bg-white border border-gray-200 p-6 shadow-sm">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-semibold text-gray-900">{PHASE_LABELS[phase] || phase}</span>
                <span className="text-gray-500">{status?.progress_percent ?? Math.round((phaseIdx / VISIBLE_PHASES.length) * 100)}%</span>
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-full bg-[#EF6C33] transition-all"
                  style={{ width: `${status?.progress_percent ?? Math.round((phaseIdx / VISIBLE_PHASES.length) * 100)}%` }}
                />
              </div>

              <ul className="mt-6 space-y-2 text-sm">
                {VISIBLE_PHASES.map((p, idx) => (
                  <li key={p} className="flex items-center gap-3">
                    <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs ${idx < phaseIdx ? 'bg-green-100 text-green-700' : idx === phaseIdx ? 'bg-[#EF6C33]/20 text-[#EF6C33]' : 'bg-gray-100 text-gray-400'}`}>
                      {idx < phaseIdx ? '✓' : idx === phaseIdx ? '•' : ''}
                    </span>
                    <span className={idx <= phaseIdx ? 'text-gray-900' : 'text-gray-400'}>
                      {PHASE_LABELS[p]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {error && (
              <div className="mt-4 rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm text-yellow-900">
                Connection hiccup — retrying… ({error})
              </div>
            )}
          </>
        )}

        {isFinished && (
          <div className="text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-3xl font-bold text-gray-900">Your new site is live!</h2>
            <div className="mt-8 grid gap-3 max-w-sm mx-auto">
              <a href="/app/overview" className="rounded-lg bg-[#EF6C33] px-6 py-3 text-sm font-semibold text-white">Open dashboard →</a>
              {status?.preview_url && (
                <a href={status.preview_url} target="_blank" rel="noreferrer" className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-900">View site</a>
              )}
              {status?.wp_login_url && (
                <a href={status.wp_login_url} target="_blank" rel="noreferrer" className="text-sm text-gray-600 underline">Log in to WordPress admin</a>
              )}
            </div>
          </div>
        )}

        {isFailed && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-6">
            <h2 className="text-xl font-bold text-red-900">We hit a snag building your site</h2>
            <p className="mt-2 text-sm text-red-800">{status?.error || 'An unexpected error occurred during provisioning.'}</p>
            <p className="mt-4 text-sm text-red-800">Our team has been notified.</p>
            <div className="mt-6">
              <a href={`mailto:${BRAND.supportEmail}`} className="rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white">Contact support</a>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
