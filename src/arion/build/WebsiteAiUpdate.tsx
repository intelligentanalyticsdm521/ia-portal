/**
 * arion/build/WebsiteAiUpdate.tsx — "Update my whole site with AI" (Brandon,
 * 6 Nov 2026, scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06: "we should already
 * have business information but we should be asking questions to make sure we
 * understand what they want").
 *
 * Digital Presence → Website → Overview has ONE button. It opens the same
 * WebsiteBuildWizard a new business uses, signed in (arion-api
 * /arion/website-build, buildApi tenantTransport, the business and the site
 * on screen), everything filled in from the Business Profile: check the basic
 * form, ARGUS on the side, pages, the read-back, build. The last step says
 * plainly that the new version replaces the pages and the one there now is
 * kept and can be put back (Versions in Website Studio).
 *
 * Open is in the address (?ai=update), so a refresh stays on it (the wizard
 * keeps its answers in this browser too).
 */
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { getViewAsTenantId } from '../../lib/viewAsTenant';
import { emergencyActAsHeaders } from '../../lib/emergencyActAs';
import { useLumenApi } from '../../hooks/useLumenApi';
import { buildApi, tenantTransport } from './buildApi';
import { WebsiteBuildWizard } from './WebsiteBuildWizard';

export const AI_UPDATE_PARAM = 'ai';
export const AI_UPDATE_VALUE = 'update';

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error('That file could not be read.'));
    fr.readAsDataURL(file);
  });
}

/** Is the update open (the address says so)? */
export function useAiUpdateOpen(): [boolean, (open: boolean) => void] {
  const [params, setParams] = useSearchParams();
  const open = params.get(AI_UPDATE_PARAM) === AI_UPDATE_VALUE;
  const set = (o: boolean) => {
    const next = new URLSearchParams(params);
    if (o) next.set(AI_UPDATE_PARAM, AI_UPDATE_VALUE); else next.delete(AI_UPDATE_PARAM);
    setParams(next, { replace: false });
    window.scrollTo?.(0, 0);
  };
  return [open, set];
}

/** The card on Website > Overview with the one button. */
export function WebsiteAiUpdateCard({ onOpen }: { onOpen: () => void }) {
  return (
    <div data-testid="website-ai-update-card" className="mb-3.5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="min-w-[220px] flex-1">
        <div className="text-sm font-bold text-slate-900">Update my whole site with AI</div>
        <div className="text-xs text-slate-500">Check your business details, answer a few questions from ARGUS, and get a new version of every page in your brand. The version you have now is kept.</div>
      </div>
      <button type="button" data-tour="website-ai-update" data-testid="website-ai-update" onClick={onOpen}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#EF6C33] px-4 text-sm font-bold text-white hover:bg-[#d75a25]">
        <Sparkles className="h-4 w-4" aria-hidden />Update my whole site with AI
      </button>
    </div>
  );
}

/** The wizard, signed in, for the website on screen. */
export function WebsiteAiUpdate({ siteId, onClose }: { siteId: string; onClose: () => void }) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const lumen = useLumenApi();
  const tenantId = (getViewAsTenantId() || activeTenantId || '').toLowerCase();
  const api = useMemo(() => buildApi(tenantTransport({
    getToken: async () => (await getToken()).accessToken,
    tenantId, siteId, extraHeaders: emergencyActAsHeaders,
  })), [getToken, tenantId, siteId]);
  // A product photo goes into the business's picture library (the same upload as Website Studio's picker).
  const uploadPicture = async (file: File) => {
    const r = await lumen.post<{ url?: string; assetId?: string; data?: { url?: string; assetId?: string } }>('/api/v1/my-brand/assets/upload', { data: await readAsDataUrl(file), filename: file.name });
    const url = r?.url ?? r?.data?.url ?? '';
    if (!url) throw new Error('The photo was not stored. Try again.');
    return { url, assetId: String(r?.assetId ?? r?.data?.assetId ?? '') || undefined };
  };
  return (
    <div data-testid="website-ai-update-open">
      <button type="button" className="mb-3 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={onClose} data-testid="website-ai-update-back">
        ← Back to Overview
      </button>
      <WebsiteBuildWizard api={api} path="self_serve" mode="update" onOpenPortal={onClose} openLabel="Back to Overview"
        seeProHref="/app/settings/plan-pricing" uploadPicture={lumen.ready ? uploadPicture : undefined} />
    </div>
  );
}
