// integrationAppPages - the app pages that take over from Settings > Connected Accounts & Integrations
// (scope SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 4, Gate D table B; every row is "port"):
// Google Analytics, Search Console, Bing Webmaster Tools, Google Business Profile, Stripe and the Lead
// intake address. Each is the ONE template (ConnectorPage) filled with that app's parts.
//
// NOTHING IS REWRITTEN. The logic, every API call, toast and confirm is the old screen's own code,
// imported from pages/settings/TenantSettings.tsx: useConnectedAccounts (Google sign-in, the property
// picker, Bing auto connect, verify and disconnect), GooglePropertyModal, InternalTrafficCard,
// GbpIntegrationCard (drawn as is; its switch is unchanged), useOliverStripeConnect and
// useOliverLeadIntake. The old screen keeps drawing them too, unchanged, until Brandon has walked both.
// test/integrations-app-pages-parity.test.mjs reads the old screen's features from its code and fails
// while one is missing here.
//
// Where each old control sits on the template: the state and Connect / Reconnect in the header, the
// account in Your connection, anything that needs the owner (a property that does not match the
// website, no property picked, Bing's failure sentences, Stripe's unfinished setup) in Needs attention,
// and the app's own settings (the internal traffic list, Bing's paste-your-own-key) in Settings.
// Behind config/featureFlags INTEGRATIONS_APP_PAGES (IntegrationAppPage only draws these when it is on).
import { useEffect, useState, type ReactNode } from "react";
import { useOliverApi } from "../../hooks/useOliverApi";
import {
  useConnectedAccounts, GooglePropertyModal, InternalTrafficCard, GbpIntegrationCard, Toast, useOliverStripeConnect, useOliverLeadIntake,
} from "../settings/TenantSettings";
import { APP_PAGE, type HubApp, type AppPageContent, type HubRequests, type Tone } from "../../lib/integrationsHub";
import { ConnectorPage } from "./ConnectorPage";

interface PageProps { app: HubApp; content: AppPageContent }
type Accounts = ReturnType<typeof useConnectedAccounts>;
const pillOf = (connected: boolean): { text: string; tone: Tone } => (connected ? { text: 'Connected', tone: "ok" } : { text: 'Not connected', tone: "grey" });
const Nothing = () => <p className="ih-em">{APP_PAGE.nothingNeeds}</p>;
const NoActivity = ({ content }: { content: AppPageContent }) => <p className="ih-em">{content.activityNone}</p>;

/** Which page an app draws. An app with no page never reaches here (IntegrationAppPage sends it on). */
export function ConnectorAppPage({ app, content }: PageProps) {
  switch (app.key) {
    case "ga4": return <GooglePage app={app} content={content} which="ga4" />;
    case "search_console": return <GooglePage app={app} content={content} which="search_console" />;
    case "bing": return <BingPage app={app} content={content} />;
    case "gbp": return <GbpPage app={app} content={content} />;
    case "stripe": return <StripePage app={app} content={content} />;
    case "lead_intake": return <LeadIntakePage app={app} content={content} />;
    default: return null;
  }
}

/** The property picker (it opens by itself on the way back from Google) and the old screen's toast. */
function GoogleWindows({ a }: { a: Accounts }) {
  const {
    showPropertyModal, setShowPropertyModal, ga4Properties, gscSites, currentGa4PropertyId, propertyModalLoading, handlePropertySelect,
    activeTenantId, siteId, apiBaseUrl, getToken, openPropertySelector, toast, setToast,
  } = a;
  return (
    <>
      {showPropertyModal && (
        <GooglePropertyModal
          ga4Properties={ga4Properties}
          gscSites={gscSites}
          currentGa4PropertyId={currentGa4PropertyId}
          loading={propertyModalLoading}
          onSelect={handlePropertySelect}
          onClose={() => setShowPropertyModal(false)}
          tenantId={activeTenantId}
          siteId={siteId}
          apiBaseUrl={apiBaseUrl}
          getToken={getToken}
          onRefreshProperties={openPropertySelector}
        />
      )}
      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  );
}

/** The Google sign-in button: Connect, or Reconnect (it runs Google's sign-in again to refresh access or switch accounts). */
function GoogleButton({ a, primary }: { a: Accounts; primary?: boolean }) {
  const { gaConnecting, gaConnected, siteId, handleGoogleConnect } = a;
  return (
    <button
      type="button"
      className={`ih-btn${primary ? " pri" : ""}`}
      disabled={gaConnecting || !siteId}
      onClick={handleGoogleConnect}
      title={gaConnected ? "Sign in with Google again to refresh access or switch accounts" : "Sign in with Google"}
      data-app-connect
    >
      {gaConnecting ? 'Connecting...' : gaConnected ? 'Reconnect' : 'Connect'}
    </button>
  );
}

/** Not connected: the Connect card. With no website yet, it says what is missing instead of a dead button. */
function GoogleConnectCard({ a }: { a: Accounts }) {
  return (
    <div className="ih-card" data-app-not-connected data-tour="integration-app-connect">
      {!a.siteId && <div className="ih-banner plain">{APP_PAGE.noSite}</div>}
      <div className="ih-btns"><GoogleButton a={a} primary /></div>
    </div>
  );
}

/** Connected: Reconnect, and "Use a different Google account" under it (the same Google sign-in, which asks which account). */
function GoogleHeadActions({ a }: { a: Accounts }) {
  return (
    <>
      <GoogleButton a={a} />
      <button type="button" className="ih-lnk" disabled={a.gaConnecting || !a.siteId} onClick={a.handleGoogleConnect} data-app-different>{APP_PAGE.differentGoogle}</button>
    </>
  );
}

// ── Google Analytics and Search Console (one Google sign-in) ─────────────────────────────────────────
function GooglePage({ app, content, which }: PageProps & { which: "ga4" | "search_console" }) {
  const a = useConnectedAccounts();
  const { gaConnected, siteId, siteDomain, currentGa4PropertyId, currentGa4PropertyName, currentGa4MatchesDomain, currentGscSiteUrl, currentGscMatchesDomain, openPropertySelector } = a;
  const ga4 = which === "ga4";
  const changeProperty = (
    <button type="button" className="ih-btn sm" onClick={openPropertySelector} data-app-change-property>
      Change property
    </button>
  );
  const attention: ReactNode[] = [];
  if (ga4 && gaConnected && !currentGa4PropertyId) {
    attention.push(<div key="none" className="ih-banner warn">⚠ No GA4 property selected: click Change property<div className="ih-btns" style={{ marginTop: 6 }}>{changeProperty}</div></div>);
  }
  if (ga4 && gaConnected && (currentGa4PropertyName || currentGa4PropertyId) && !currentGa4MatchesDomain && siteDomain) {
    attention.push(<div key="ga4" className="ih-banner warn" title={`This property's name doesn't match ${siteDomain}`}>{`This property's name doesn't match ${siteDomain}`}.<div className="ih-btns" style={{ marginTop: 6 }}>{changeProperty}</div></div>);
  }
  if (!ga4 && gaConnected && currentGscSiteUrl && !currentGscMatchesDomain && siteDomain) {
    attention.push(<div key="gsc" className="ih-banner warn" title={`This GSC site doesn't match ${siteDomain}`}>{`This GSC site doesn't match ${siteDomain}`}.<div className="ih-btns" style={{ marginTop: 6 }}>{changeProperty}</div></div>);
  }

  return (
    <ConnectorPage
      app={app}
      content={content}
      panes
      pill={pillOf(gaConnected)}
      attentionCount={attention.length}
      headActions={gaConnected && <GoogleHeadActions a={a} />}
      connectCard={!gaConnected && <GoogleConnectCard a={a} />}
      connection={ga4 ? (
        <>
          <div className="ih-kv">
            <span>Connected to:</span>
            <b className="ih-wrap" title={currentGa4PropertyName || currentGa4PropertyId || ''}>
              {gaConnected && (currentGa4PropertyName || currentGa4PropertyId) ? (currentGa4PropertyName || currentGa4PropertyId) : pillOf(gaConnected).text}
              {gaConnected && !currentGa4MatchesDomain && siteDomain && (currentGa4PropertyName || currentGa4PropertyId) && (
                <span className="ih-warn-text"> ⚠ doesn't match {siteDomain}</span>
              )}
            </b>
          </div>
          {gaConnected && <div className="ih-btns">{changeProperty}</div>}
        </>
      ) : (
        <>
          <div className="ih-kv">
            <span>Connected to:</span>
            <b className="ih-wrap" title={currentGscSiteUrl || ''}>
              {gaConnected && currentGscSiteUrl ? currentGscSiteUrl.replace(/^sc-domain:/, '') : pillOf(gaConnected).text}
              {gaConnected && currentGscSiteUrl && !currentGscMatchesDomain && siteDomain && (
                <span className="ih-warn-text"> ⚠ doesn't match {siteDomain}</span>
              )}
            </b>
          </div>
          <p className="ih-em">Uses the same Google connection as Analytics</p>
          {gaConnected && <div className="ih-btns">{changeProperty}</div>}
        </>
      )}
      attention={attention.length ? attention : <Nothing />}
      activity={<NoActivity content={content} />}
      settings={ga4 ? <InternalTrafficCard siteId={siteId} /> : undefined}
    >
      <GoogleWindows a={a} />
    </ConnectorPage>
  );
}

// ── Bing Webmaster Tools ─────────────────────────────────────────────────────────────────────────────
function BingPage({ app, content }: PageProps) {
  const a = useConnectedAccounts();
  const {
    siteId, bingStatus, bingConnected, bingAutoConnecting, bingAutoResult, bingAdvancedOpen, setBingAdvancedOpen,
    bingKeyInput, setBingKeyInput, bingVerifying, bingResult, handleBingAutoConnect, handleBingVerify, handleBingDisconnect,
  } = a;
  const failed = bingAutoResult && !bingAutoResult.connected && !bingAutoConnecting;
  const keyRefused = bingResult && !bingResult.verified;
  const keyWarning = bingResult?.verified && bingResult.warning;
  const attention: ReactNode[] = [];
  if (failed) {
    attention.push(
      <div key="auto" className="ih-banner warn" data-app-bing-failed>
        {bingAutoResult.stage === 'verify_timeout'
          ? bingAutoResult.error
          : bingAutoResult.stage === 'dns_write'
          ? APP_PAGE.bingDnsFailed
          : APP_PAGE.bingFailed}
      </div>,
    );
  }
  if (keyWarning) attention.push(<div key="warn" className="ih-banner warn">{bingResult.warning}</div>);

  return (
    <ConnectorPage
      app={app}
      content={content}
      panes
      pill={pillOf(bingConnected)}
      attentionCount={attention.length}
      headActions={bingConnected && (
        <button type="button" className="ih-btn" onClick={handleBingDisconnect} data-app-disconnect>
          Disconnect
        </button>
      )}
      connectCard={!bingConnected && (
        <div className="ih-card" data-app-not-connected data-tour="integration-app-connect">
          {!siteId && <div className="ih-banner plain">{APP_PAGE.noSite}</div>}
          <div className="ih-btns">
            <button type="button" className="ih-btn pri" onClick={handleBingAutoConnect} disabled={bingAutoConnecting || !siteId} data-app-connect>
              {bingAutoConnecting ? 'Connecting: verifying ownership...' : 'Connect'}
            </button>
          </div>
          {bingAutoConnecting && (
            <div className="ih-banner plain">
              Adding your site to Bing · writing DNS verification · checking every 8 seconds for Bing to confirm. This typically takes 30-90 seconds but can take up to 3 minutes.
            </div>
          )}
        </div>
      )}
      connection={(
        <div className="ih-kv">
          <span>{APP_PAGE.site}</span>
          <b className="ih-wrap">{bingConnected && bingStatus?.siteUrl ? bingStatus.siteUrl : pillOf(bingConnected).text}</b>
        </div>
      )}
      attention={attention.length ? attention : <Nothing />}
      activity={<NoActivity content={content} />}
      settings={bingConnected ? <p className="ih-em">{APP_PAGE.bingConnectedNoSettings}</p> : (
        <div className="ih-stack" data-app-bing-advanced>
          <div>
            <button type="button" className="ih-lnk" onClick={() => setBingAdvancedOpen(v => !v)} aria-expanded={bingAdvancedOpen}>
              {bingAdvancedOpen ? '▾ Hide advanced' : '▸ Advanced: use my own Bing account'}
            </button>
          </div>
          {bingAdvancedOpen && (
            <div className="ih-banner plain ih-stack">
              <b>Paste your Bing Webmaster API key</b>
              <ol className="ih-list" style={{ listStyle: "decimal" }}>
                <li>Open <a href="https://www.bing.com/webmasters/" target="_blank" rel="noopener noreferrer" className="ih-lnk">bing.com/webmasters</a> and sign in</li>
                <li>Your site → Settings → API Access → API Key → Copy</li>
              </ol>
              <div className="ih-btns">
                <input
                  type="text"
                  placeholder="Bing API key"
                  value={bingKeyInput}
                  onChange={e => setBingKeyInput(e.target.value)}
                  className="ih-code"
                  style={{ flex: "1 1 180px", width: "auto" }}
                />
                <button type="button" className="ih-btn pri" onClick={handleBingVerify} disabled={bingVerifying || !bingKeyInput.trim()}>
                  {bingVerifying ? 'Verifying...' : 'Verify & Connect'}
                </button>
              </div>
              {keyRefused && (
                <div className="ih-err">
                  {bingResult.error === 'invalid_key' ? 'Bing rejected this key as invalid.' : APP_PAGE.bingKeyFailed}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    >
      <GoogleWindows a={a} />
    </ConnectorPage>
  );
}

// ── Google Business Profile: the card as it is (its own Select Business, Connect / Reconnect, Disconnect) ──
function GbpPage({ app, content }: PageProps) {
  const a = useConnectedAccounts();
  const { siteId, gaConnected, gaConnecting, handleGoogleConnect } = a;
  return (
    <ConnectorPage
      app={app}
      content={content}
      panes
      pill={pillOf(gaConnected)}
      connection={<GbpIntegrationCard siteId={siteId} gaConnected={gaConnected} gaConnecting={gaConnecting} onConnectGoogle={handleGoogleConnect} />}
      attention={<Nothing />}
      activity={<NoActivity content={content} />}
    >
      <GoogleWindows a={a} />
    </ConnectorPage>
  );
}

// ── Stripe: Not connected / finish onboarding / ready to charge; Connect / Continue setup / Manage ────
function StripePage({ app, content }: PageProps) {
  const { st, busy, err, connect, connected, ready2 } = useOliverStripeConnect();
  const button = (primary: boolean) => (
    <button type="button" onClick={connect} disabled={busy} className={`ih-btn${primary ? " pri" : ""}`} data-app-connect>
      {busy ? 'Opening…' : ready2 ? 'Manage' : connected ? 'Continue setup' : 'Connect'}
    </button>
  );
  const pill: { text: string; tone: Tone } = ready2 ? { text: "Ready to charge", tone: "ok" } : connected ? { text: "Finish setup", tone: "warn" } : pillOf(false);
  return (
    <ConnectorPage
      app={app}
      content={content}
      panes
      pill={pill}
      error={err}
      attentionCount={connected && !ready2 ? 1 : 0}
      headActions={connected && button(false)}
      connectCard={!connected && (
        <div className="ih-card" data-app-not-connected data-tour="integration-app-connect">
          <div className="ih-btns">{button(true)}</div>
        </div>
      )}
      connection={(
        <>
          <div className="ih-kv">
            <span>{APP_PAGE.health}</span>
            <b>{ready2 ? 'Connected: ready to charge' : connected ? 'Connected: finish onboarding' : 'Not connected'}</b>
          </div>
          {connected && st?.stripeAccountId && (
            <div className="ih-kv"><span>{APP_PAGE.account}</span><b className="ih-wrap">{st.type === 'express' ? 'Express' : 'Standard'} · {st.stripeAccountId}</b></div>
          )}
        </>
      )}
      attention={connected && !ready2 ? (
        <div className="ih-banner warn">{APP_PAGE.stripeFinish}<div className="ih-btns" style={{ marginTop: 6 }}>{button(false)}</div></div>
      ) : <Nothing />}
      activity={<NoActivity content={content} />}
    />
  );
}

// ── Lead intake address: Show the address and key, Rotate key (with confirm) ───────────────────────────
function LeadIntakePage({ app, content }: PageProps) {
  const { data, shown, busy, load, rotate } = useOliverLeadIntake();
  const oliver = useOliverApi();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!oliver.ready) return;
    oliver.get<HubRequests>("/integrations").then((r) => setOn(!!r?.lead_intake?.on)).catch(() => {});
  }, [oliver]);
  const selectAll = (e: React.MouseEvent<HTMLInputElement>) => (e.target as HTMLInputElement).select();
  return (
    <ConnectorPage
      app={app}
      content={content}
      panes
      pill={data || on ? { text: APP_PAGE.leadIntakeOn, tone: "ok" } : pillOf(false)}
      connection={(
        <>
          <div className="ih-kv">
            <span>{data ? 'Endpoint active' : 'Reveal endpoint'}</span>
            <b>
              {!shown ? (
                <button type="button" onClick={load} disabled={busy} className="ih-btn pri" data-app-reveal>
                  {busy ? 'Loading…' : 'Show'}
                </button>
              ) : (
                <button type="button" onClick={rotate} disabled={busy} className="ih-btn" data-app-rotate>
                  {busy ? '…' : 'Rotate key'}
                </button>
              )}
            </b>
          </div>
          <p className="ih-em">External form submissions create OLIVER service requests.</p>
          {data && (
            <div className="ih-stack" data-app-lead-intake>
              <div>
                <div className="ih-em">POST URL</div>
                <input readOnly value={data.post_url} onClick={selectAll} className="ih-code" aria-label="POST URL" />
              </div>
              <div>
                <div className="ih-em">{data.header_name}</div>
                <input readOnly value={data.intake_key} onClick={selectAll} className="ih-code" aria-label={data.header_name} />
              </div>
            </div>
          )}
        </>
      )}
      attention={<Nothing />}
      activity={<NoActivity content={content} />}
    />
  );
}
