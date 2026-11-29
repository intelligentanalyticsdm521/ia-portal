// @deprecated 2026-06-12 � orphan after refactor. Superseded by F-139 plugin distribution � provisioning now handled by arion-api /plugin/* endpoints. Confirm with founder before deletion (task #174).
// ArionPluginProvisioningPage — Mint plugin provisioning codes + show install paths.
//
// Three install options after minting:
//   1. Zero-touch WP-CLI: pre-seed ia_pending_provision_code at site creation
//      (Hostinger first-boot script). Plugin auto-redeems on admin_init.
//   2. Magic link: send the URL to the customer; one click redeems in browser.
//   3. Manual code: customer pastes into plugin Settings → Connect to ARION.
import { useEffect, useMemo, useState } from "react";
import type { PortalService, ServiceStatus } from "../../config/serviceCatalog";
import { useAccessToken } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { ArionApiError, mintProvisionCode, type ProvisionCodeResponse } from "../../lib/arionApi";
import { useArionSites } from "./useArionSites";
import { siteLabels } from "../../arion/siteLabel";
import { Copy, Check, Sparkles, Link as LinkIcon, Terminal, Key, Globe } from "lucide-react";

interface Props { service: PortalService; status: ServiceStatus; }

export function ArionPluginProvisioningPage(_: Props) {
  const apiBaseUrl = (import.meta.env.VITE_ARION_API_BASE_URL as string) || "";
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const { sites, selectedSiteId, setSelectedSiteId } = useArionSites();
  const [mint, setMint] = useState<ProvisionCodeResponse["data"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const selectedSite = useMemo(() => sites.find(s => s.siteId === selectedSiteId) || null, [sites, selectedSiteId]);

  async function doMint() {
    if (!activeTenantId || !apiBaseUrl || !selectedSiteId) return;
    setBusy(true); setError(null);
    try {
      const token = await getToken();
      const r = await mintProvisionCode({
        baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId,
        siteId: selectedSiteId, ttl_days: 7,
      });
      setMint(r.data);
    } catch (err) {
      setError(err instanceof ArionApiError ? `${err.message} (${err.status})` : (err as Error).message);
    } finally { setBusy(false); }
  }

  async function copy(text: string, key: string) {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 2000); }
    catch (e) { alert(`Copy failed: ${(e as Error).message}`); }
  }

  // Clear mint when switching sites
  useEffect(() => { setMint(null); }, [selectedSiteId]);

  return (
    <div className="arion-page">
      <div className="card">
        <div className="card-hdr">
          <div>
            <div className="card-ttl">Plugin Provisioning</div>
            <div className="card-sub">Make a one-time code that connects your WordPress website's plugin to this business</div>
          </div>
        </div>

        <div className="px-1 pb-3 text-xs text-slate-600">
          <strong className="text-slate-800">How it works:</strong>{" "}
          The code ties the plugin to this business, this website and its plan. Each code works once and expires in 7 days.
          Paste it into the plugin's Settings page on your website, send the link below, or give your web host the command (for a website your host sets up for you).
        </div>

        <div className="px-1 pb-3">
          <label className="text-[10px] uppercase font-semibold text-slate-600 mb-1 block">Site</label>
          <select value={selectedSiteId || ""} onChange={(e) => setSelectedSiteId(e.target.value)}
            className="w-full max-w-md text-sm border border-slate-300 rounded p-1.5">
            <option value="">Pick a site…</option>
            {(() => { const labels = siteLabels(sites); return sites.map((s, i) => <option key={s.siteId} value={s.siteId}>{labels[i]}</option>); })()}
          </select>
        </div>

        <div className="px-1 pb-4">
          <button disabled={!selectedSiteId || busy} onClick={doMint}
            className="text-sm px-4 py-1.5 rounded bg-[#1A7DB5] text-white disabled:opacity-50 flex items-center gap-1">
            <Sparkles className="h-4 w-4" /> {busy ? "Making the code…" : "Make code"}
          </button>
          {error && <div className="text-xs text-rose-700 mt-2">{error}</div>}
        </div>
      </div>

      {mint && (
        <>
          <div className="card mt-3">
            <div className="card-hdr">
              <div>
                <div className="card-ttl flex items-center gap-2">
                  <Key className="h-4 w-4 text-[#FFD166]" /> Code generated
                </div>
                <div className="card-sub">For <code className="text-xs">{mint.site.domain}</code> · expires {new Date(mint.expires_at).toLocaleString()}</div>
              </div>
            </div>
            <div className="px-1 pb-3">
              <div className="text-2xl font-mono font-bold tracking-wider text-center bg-slate-900 text-amber-200 p-4 rounded">
                {mint.code}
              </div>
            </div>
          </div>

          {/* Option 1: Zero-touch via WP-CLI */}
          <Option icon={Terminal} title="For your web host: the setup command (WP-CLI)" badge="recommended"
            body="Your web host runs this when it creates the website. The plugin connects itself the first time someone signs in to WordPress."
            value={mint.install_options.zero_touch_wp_cli} copyKey="wp-cli" copied={copied} onCopy={copy} />

          <Option icon={Terminal} title="For your web host: the other form of the command"
            body="If the command above does not work on your host, this one does the same thing."
            value={mint.install_options.zero_touch_wp_cli_alt} copyKey="wp-eval" copied={copied} onCopy={copy} />

          {/* Option 2: Magic link */}
          <Option icon={LinkIcon} title="Connect link"
            body="Open this link (or send it to whoever runs the website). One click opens WordPress and connects the plugin."
            value={mint.install_options.magic_link} copyKey="magic" copied={copied} onCopy={copy} />

          {/* Option 3: Manual */}
          <Option icon={Globe} title="Manual paste"
            body="Or paste this code into the plugin on your website: Settings → Connect to ARION."
            value={mint.install_options.manual_code} copyKey="manual" copied={copied} onCopy={copy} />
        </>
      )}
    </div>
  );
}

function Option({ icon: Icon, title, badge, body, value, copyKey, copied, onCopy }: {
  icon: typeof Terminal; title: string; badge?: string; body: string; value: string; copyKey: string;
  copied: string | null; onCopy: (v: string, k: string) => void;
}) {
  return (
    <div className="card mt-3">
      <div className="card-hdr">
        <div>
          <div className="card-ttl flex items-center gap-2">
            <Icon className="h-4 w-4 text-[#1A7DB5]" /> {title}
            {badge && <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">{badge}</span>}
          </div>
          <div className="card-sub">{body}</div>
        </div>
      </div>
      <div className="px-1 pb-3">
        <div className="relative">
          <pre className="font-mono text-xs bg-slate-100 border border-slate-200 rounded p-3 overflow-x-auto whitespace-pre-wrap break-all">{value}</pre>
          <button onClick={() => onCopy(value, copyKey)}
            className="absolute top-2 right-2 text-xs px-2 py-1 rounded bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1">
            {copied === copyKey ? <><Check className="h-3 w-3 text-emerald-600" /> Copied</> : <><Copy className="h-3 w-3" /> Copy</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ArionPluginProvisioningPage;
