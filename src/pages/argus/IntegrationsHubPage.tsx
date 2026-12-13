// IntegrationsHubPage - ARGUS > Connections > Integrations (/app/services/forge_integrations): one hub for
// every app a business uses. Approved mockup walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html
// (Brandon, 19 Nov 2026: "This is not the UI we designed with the logos and full integrations list that we
// talked about. Anything we don't have set up for integrations needs a coming soon."). Screens built here:
// 1 Browse (search, category chips with counts, every app with its lettermark logo), 2 Connected (every
// connection with its health, read live from the product that owns it), 3 Requests (Ask for an app, Tell
// me when it's ready), 6 the Payroll category, 8 phone width. Screen 4 (the QuickBooks page) is
// IntegrationAppPage. Words, catalog and readers: lib/integrationsHub.ts. LATER (Q1 2027, not dropped):
// QuickBooks two-mode connect, apps as workflow starts and steps, the daily health check + emails, the
// Most asked admin list.
// 25 Nov 2026, behind the app-pages switch (config/featureFlags INTEGRATIONS_APP_PAGES; off = this page as
// it was): tiles and Connected rows open the per-app pages (lib routedApps); health in the hub (mockup
// screens 2 and 8, scope 3.3): the last check cell says Today and the time, every reason is one plain
// sentence from the words file, Reconnect goes straight to the app's own sign-in (calendars always did;
// now social networks, QuickBooks, Google and Stripe's setup too) with Use a different account under it,
// and a social connection follows LUMEN's rule (expired = needs reconnect; your own Disconnect is not).
// It replaces the five-card page (ArgusConnectionsPage, kept until Brandon walks both: Gate D,
// test/integrations-hub-parity.test.mjs).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useStellaApi } from "../../hooks/useStellaApi";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useFlowsApi } from "../../hooks/useFlows";
import { useSocialConnectionsReader } from "../../hooks/useSocialConnectionsReader";
import { useAccessToken } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { listArionSites, getGoogleProperties, getBingStatus, connectGoogle } from "../../lib/arionApi";
import { INTEGRATIONS_APP_PAGES } from "../../config/featureFlags";
import { accountStepFor, type AccountStep } from "../../lib/socialConnectAccount";
import { socialStartAddress } from "../../lib/socialConnect";
import { emergencyActAsHeaders } from "../../lib/emergencyActAs";
import type { QboStatus } from "../../lib/quickbooksConnection";
import type { CalendarStatus } from "../../lib/calendarConnections";
import type { PayrollOverview } from "../../lib/payrollRuns";
import {
  HUB, appByKey, searchApps, categoryChips, groupByCategory, paneChips, paneApps, DEFAULT_PANE, type BrowsePane, tileView, connectedRows, stripCounts,
  requestStatus, notifyStatusWords, askedKeys, shortDate, qboLive, stripeLive, calendarLive, banksLive,
  gustoLive, socialLive, googleLive, bingLive, leadIntakeLive, customLive,
  routedApps, lastCheckWords, reconnectPlan, APP_PAGE_ROUTE,
  type HubApp, type LiveMap, type Tone, type HubRequests, type ConnectedRow, type CategoryKey,
} from "../../lib/integrationsHub";
import { HUB_CSS } from "./hubStyles";

type Tab = "browse" | "connected" | "requests";
/**
 * Which Reconnect click owns the shared "iadm-social-oauth" window: a late answer to an older click never
 * moves or closes it (Codex 13 Dec). Kept outside the page so leaving and coming back does not reset it.
 */
const socialAttempt = { current: 0 };
/** The catalog as this build routes it: the apps with a page open it when the app-pages switch is on. */
const CATALOG = routedApps(INTEGRATIONS_APP_PAGES);

export function Logo({ app, large }: { app: Pick<HubApp, "logo" | "name">; large?: boolean }) {
  return <span className={`ih-logo${large ? " lg" : ""}`} style={{ background: app.logo.bg, color: app.logo.fg || "#fff" }} aria-hidden="true" data-hub-logo>{app.logo.text}</span>;
}
export function Pill({ text, tone }: { text: string; tone: Tone }) {
  return <span className={`ih-pill ih-${tone}`}>{text}</span>;
}
const errWords = (e: unknown, fallback: string) => {
  const m = (e as { message?: string })?.message;
  return m && !/^\d{3}\b|fetch|network/i.test(m) ? m : fallback;
};

export function IntegrationsHubPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tab: Tab = (["connected", "requests"].includes(params.get("tab") || "") ? params.get("tab") : "browse") as Tab;
  const category = (params.get("category") || DEFAULT_PANE) as BrowsePane;
  const [query, setQuery] = useState(params.get("q") || "");

  const oliver = useOliverApi();
  const stella = useStellaApi();
  const spark = useSparkApi();
  const flows = useFlowsApi();
  const readSocial = useSocialConnectionsReader();
  const { getToken } = useAccessToken();
  const { activeTenantId } = useAppState();

  const [live, setLive] = useState<LiveMap>({});
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [requests, setRequests] = useState<HubRequests | null>(null);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [askOpen, setAskOpen] = useState<string | null>(null);
  const [openWhy, setOpenWhy] = useState<string | null>(null);
  // Health in the hub (switch on): the website Google reconnects for, and a social network's own
  // "use a different account" step (its sign-out, then Connect), opened only from the small link.
  const [googleSite, setGoogleSite] = useState<{ baseUrl: string; tenantId: string; siteId: string } | null>(null);
  const [accountStep, setAccountStep] = useState<{ key: string; step: AccountStep } | null>(null);
  const platformHost = ((import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "").replace(/\/$/, "");
  const platformBase = platformHost ? `${platformHost}/api/v1` : "";
  const put = useCallback((part: LiveMap) => { setLive((m) => ({ ...m, ...part })); setCheckedAt(new Date()); }, []);

  // Each product answers for its own connections; one that cannot be read leaves its tiles on the catalog.
  useEffect(() => {
    if (!oliver.ready) return;
    oliver.get<QboStatus>("/accounting/qbo/status").then((s) => put({ quickbooks: qboLive(s) || undefined })).catch(() => {});
    oliver.get<{ connected: boolean; readyToCharge?: boolean; stripeAccountId?: string }>("/settings/stripe").then((s) => put({ stripe: stripeLive(s) || undefined })).catch(() => {});
    oliver.get<CalendarStatus>("/booking/calendar/status").then((s) => put(calendarLive(s))).catch(() => {});
  }, [oliver, put]);
  const loadRequests = useCallback(async () => {
    if (!oliver.ready) return;
    try {
      const r = await oliver.get<HubRequests>("/integrations");
      setRequests(r); setRequestsError(null);
      put({ lead_intake: leadIntakeLive(r?.lead_intake?.on) || undefined });
    } catch { setRequestsError(HUB.loadFailed); }
  }, [oliver, put]);
  useEffect(() => { void loadRequests(); }, [loadRequests]);
  useEffect(() => {
    if (!stella.ready) return;
    Promise.all([stella.get<{ configured: boolean; itemCount: number }>("/ledger/plaid/status"), stella.get<Array<Record<string, string | null>>>("/ledger/plaid/items")])
      .then(([s, items]) => put({ banks: banksLive(s, items) || undefined })).catch(() => {});
    stella.get<PayrollOverview>("/ledger/payroll/overview").then((o) => put({ gusto: gustoLive(o) || undefined })).catch(() => {});
  }, [stella, put]);
  useEffect(() => {
    if (!readSocial) return;
    readSocial().then((c) => put(socialLive(c, { strict: INTEGRATIONS_APP_PAGES }))).catch(() => {});
    if (!INTEGRATIONS_APP_PAGES) return;
    // The sign-in window says when it is done: read the connections again so the amber row clears.
    const onMessage = (e: MessageEvent) => {
      if ((e.data as { type?: string } | null)?.type === "social-oauth") readSocial().then((c) => put(socialLive(c, { strict: true }))).catch(() => {});
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [readSocial, put]);
  useEffect(() => {
    if (!flows.ready || !spark.ready) return;
    Promise.allSettled([flows.connections(), spark.get<{ data?: Array<{ is_active?: boolean }> } | Array<{ is_active?: boolean }>>("/api/v1/webhook-subscriptions")]).then(([inb, out]) => {
      const subs = out.status === "fulfilled" ? (Array.isArray(out.value) ? out.value : out.value?.data || []) : null;
      const made = inb.status === "fulfilled" ? inb.value.length + (subs ? subs.length : 0) : null;
      put(customLive(made, subs ? subs.filter((s) => s.is_active).length : null));
    });
  }, [flows, spark, put]);
  useEffect(() => {
    const base = import.meta.env.VITE_ARION_API_BASE_URL as string;
    if (!base || !activeTenantId) return;
    let cancelled = false;
    (async () => {
      try {
        const t = await getToken();
        const p = { baseUrl: base, bearerToken: t.accessToken, tenantId: activeTenantId };
        const site = (await listArionSites(p)).sites?.[0];
        if (!site || cancelled) return;
        setGoogleSite({ baseUrl: base, tenantId: activeTenantId, siteId: site.siteId });
        const [g, b] = await Promise.allSettled([getGoogleProperties({ ...p, siteId: site.siteId }), getBingStatus({ ...p, siteId: site.siteId })]);
        if (cancelled) return;
        put({ ...googleLive(g.status === "fulfilled" ? g.value?.data : null), bing: bingLive(b.status === "fulfilled" ? b.value : null) || undefined });
      } catch { /* no ARION site: Google and Bing stay Not connected */ }
    })();
    return () => { cancelled = true; };
  }, [activeTenantId, getToken, put]);

  const asked = useMemo(() => askedKeys(requests), [requests]);
  const counts = requests?.asked_counts || {};
  const rows = useMemo(() => connectedRows(live, CATALOG), [live]);
  const strip = stripCounts(rows);
  const found = useMemo(() => searchApps(query, CATALOG), [query]);
  // A search looks through every app, so it never hides an app that is not on Your apps.
  const shown = paneApps(query.trim() && category === DEFAULT_PANE ? "all" : category, found, live);
  const needsYou = rows.filter((r) => r.group === "needs_you");

  const setTab = (t: Tab) => { setNotice(null); const n = new URLSearchParams(params); if (t === "browse") n.delete("tab"); else n.set("tab", t); setParams(n, { replace: true }); };
  const setCategory = (c: BrowsePane) => { const n = new URLSearchParams(params); if (c === DEFAULT_PANE) n.delete("category"); else n.set("category", c); setParams(n, { replace: true }); };

  async function tellMe(app: HubApp) {
    if (!oliver.ready) return;
    setBusy(app.key); setError(null); setNotice(null);
    try {
      setRequests(await oliver.post<HubRequests>("/integrations/notify", { key: app.key, app: app.name }));
      // The Payroll page's own "Tell us I use this" says the same (one list, two ways in).
      if (app.payrollService && stella.ready) stella.post("/ledger/payroll/interest", { service: app.payrollService }).catch(() => {});
      setNotice(HUB.told(app.name));
    } catch (e) { setError(errWords(e, "That did not save. Try again in a minute.")); }
    finally { setBusy(null); }
  }
  async function stopTelling(key: string, name: string) {
    setBusy(`stop:${key}`); setError(null); setNotice(null);
    try { setRequests(await oliver.del<HubRequests>(`/integrations/notify/${encodeURIComponent(key)}`)); setNotice(HUB.stopped(name)); }
    catch (e) { setError(errWords(e, "That did not save. Try again in a minute.")); }
    finally { setBusy(null); }
  }
  /** A social network's own sign-in window (the one Social Channels opens). */
  function openSocial(platform: string, row: ConnectedRow) {
    if (!activeTenantId || !platformBase) { navigate(row.app.to); return; }
    setAccountStep(null); setError(null);
    const w = 600, h = 720;
    const top = Math.max(0, (window.outerHeight - h) / 2 + window.screenY);
    const left = Math.max(0, (window.outerWidth - w) / 2 + window.screenX);
    // The window opens blank on the click (no popup blocker), then goes to the signed start address
    // Social Channels uses (lib/socialConnect.ts socialStartAddress; D-PLATFORM-SOCIAL-START-OPEN).
    const popup = window.open("about:blank", "iadm-social-oauth", `width=${w},height=${h},top=${top},left=${left},menubar=no,toolbar=no,location=no,status=no`);
    if (!popup) { setError(HUB.popupBlocked); return; }
    const tenantId = activeTenantId;
    const attempt = ++socialAttempt.current;
    void (async () => {
      try {
        const t = await getToken();
        const headers = { Authorization: `Bearer ${t.accessToken}`, "x-tenant-key": tenantId, ...emergencyActAsHeaders() };
        const address = await socialStartAddress(platformHost, platform, tenantId, headers);
        if (attempt === socialAttempt.current) popup.location.replace(address);
      } catch (e) {
        if (attempt !== socialAttempt.current) return;
        popup.close();
        setError((e as Error)?.message || "Connect could not start. Please try again in a minute.");
      }
    })();
  }
  async function reconnect(row: ConnectedRow) {
    const plan = reconnectPlan(row, INTEGRATIONS_APP_PAGES);
    if (plan.kind === "page") { navigate(plan.to); return; }
    if (plan.kind === "social") { openSocial(plan.platform, row); return; }
    if (plan.kind === "google" ? !googleSite : !oliver.ready) { navigate(row.app.to); return; }
    setBusy(`re:${row.app.key}`); setError(null);
    try {
      let url: string | undefined;
      if (plan.kind === "calendar") {
        const provider = plan.provider;
        // Straight to the provider's sign-in; its account picker lets you choose another account.
        url = (await oliver.post<{ auth_url: string }>(`/booking/calendar/${provider}/connect`, {}))?.auth_url;
      } else if (plan.kind === "quickbooks") {
        url = (await oliver.post<{ auth_url: string }>("/accounting/qbo/connect", { from: "integrations" }))?.auth_url;
      } else if (plan.kind === "stripe") {
        url = (await oliver.post<{ onboardingUrl: string }>("/settings/stripe/connect"))?.onboardingUrl;
      } else if (googleSite) {
        // Google's own sign-in; back on the Google Analytics page the property picker opens.
        const t = await getToken();
        url = (await connectGoogle({ ...googleSite, setupMode: "ARION_AUTO_SETUP", returnUrl: `${window.location.origin}${APP_PAGE_ROUTE("ga4")}?google_connected=1`, bearerToken: t.accessToken })).authUrl;
      }
      if (url) window.location.assign(url); else { navigate(row.app.to); setBusy(null); }
    } catch (e) { setError(errWords(e, HUB.reconnectFailed)); setBusy(null); }
  }
  /** "Use a different ... account": a social network offers its own sign-out first; the others ask which account when they sign in. */
  function different(row: ConnectedRow) {
    const plan = reconnectPlan(row, INTEGRATIONS_APP_PAGES);
    const step = plan.kind === "social" ? accountStepFor(plan.platform) : null;
    if (step) { setAccountStep(accountStep?.key === row.app.key ? null : { key: row.app.key, step }); return; }
    void reconnect(row);
  }

  return (
    <div className="ih" data-integrations-hub>
      <style>{HUB_CSS}</style>
      <section className="ih-head" data-tour="integrations-hub-head">
        <div>
          <h1 className="ih-t">{HUB.title}</h1>
          {tab === "browse" && <p className="ih-s ih-desk-only">{HUB.intro}</p>}
        </div>
        <div className="ih-tabs" role="tablist" data-tour="integrations-hub-tabs">
          {(["browse", "connected", "requests"] as Tab[]).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)} data-hub-tab={t}>
              {HUB.tabs[t]}
              {t === "connected" && strip.needsYou > 0 && <span className="ih-ct w">{HUB.needsYou(strip.needsYou)}</span>}
              {t === "requests" && (requests?.asks.length || 0) > 0 && <span className="ih-ct">{requests!.asks.length}</span>}
            </button>
          ))}
        </div>
        {tab === "browse" && (
          <>
            <label className="ih-search" data-tour="integrations-hub-search">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={HUB.searchPlaceholder} aria-label={HUB.searchPlaceholderShort} data-hub-search />
            </label>
            <div className="ih-chips" data-tour="integrations-hub-chips">
              {paneChips(found, live).map((c) => (
                <button key={c.key} type="button" className={category === c.key ? "on" : ""} onClick={() => setCategory(c.key)} data-hub-chip={c.key}>{c.label}<em>{c.count}</em></button>
              ))}
            </div>
          </>
        )}
      </section>

      {notice && <div className="ih-note" role="status">{notice}</div>}
      {error && <div className="ih-err" role="alert">{error}</div>}

      {tab === "browse" && (
        <>
          {needsYou[0] && (
            <div className="ih-banner warn ih-phone-only" data-hub-phone-banner>
              <b>{HUB.phoneBanner(needsYou[0].name)}</b>{" "}
              <button type="button" className="ih-lnk" onClick={() => void reconnect(needsYou[0])}>{HUB.reconnect}</button>
            </div>
          )}
          {shown.length === 0 && query.trim() && (
            <div className="ih-banner plain" data-hub-no-match>
              {HUB.noMatch(query.trim())} <button type="button" className="ih-lnk" onClick={() => setAskOpen(query.trim())}>{HUB.askForIt}</button>
            </div>
          )}
          {groupByCategory(shown).map((g) => (
            <section key={g.key} data-hub-category={g.key} data-tour={g.key === "payroll" ? "argus-payroll-card" : undefined}>
              <div className="ih-cat">{g.label}</div>
              <div className="ih-tiles" style={{ marginTop: 6 }}>
                {g.apps.map((app) => {
                  const v = tileView(app, live, asked, counts);
                  const hl = app.key === "quickbooks" || app.key === "gusto";
                  return (
                    <div key={app.key} className={`ih-tile${hl ? " hl" : ""}`} data-hub-tile={app.key} data-tour={app.key === "quickbooks" ? "integrations-hub-tile" : undefined}>
                      <div className="ih-top"><Logo app={app} /><span className="ih-n">{app.name}</span></div>
                      <p className="ih-d">{app.sentence}</p>
                      <div className="ih-used">{v.used}</div>
                      <div className="ih-ft">
                        {app.kind === "import"
                          ? <Link to={app.to} className="ih-pill ih-soon" style={{ textDecoration: "none" }}>{v.pill.text}</Link>
                          : <Pill {...v.pill} />}
                        {v.action.kind === "tell" ? (
                          v.asked ? <Pill text={HUB.youAsked} tone="argus" /> : (
                            <button type="button" className="ih-btn sm" disabled={busy === app.key || !oliver.ready} onClick={() => void tellMe(app)} data-hub-tell={app.key}>{v.action.label}</button>
                          )
                        ) : v.action.kind === "why" ? (
                          <button type="button" className="ih-lnk" aria-expanded={openWhy === app.key} onClick={() => setOpenWhy(openWhy === app.key ? null : app.key)} data-hub-why={app.key}>{v.action.label}</button>
                        ) : (
                          <Link to={app.to} className="ih-lnk" data-hub-open={app.key}>{v.action.label}</Link>
                        )}
                      </div>
                      {openWhy === app.key && (
                        <div className="ih-banner plain" data-hub-why-text={app.key}>
                          {v.why}
                          <div className="ih-btns" style={{ marginTop: 6 }}>
                            {app.to !== "/app/services/forge_integrations" && <Link to={app.to} className="ih-btn sm">{app.openLabel || HUB.open}</Link>}
                            {v.asked ? <Pill text={HUB.youAsked} tone="argus" /> : <button type="button" className="ih-btn sm" disabled={busy === app.key || !oliver.ready} onClick={() => void tellMe(app)}>{HUB.tellMe}</button>}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <div className="ih-banner plain" data-tour="integrations-hub-ask">
            {HUB.cantFind} <button type="button" className="ih-lnk" style={{ fontWeight: 700 }} onClick={() => setAskOpen(query.trim())} data-hub-ask-open>{HUB.askForIt}</button> {HUB.cantFindTail}
          </div>
        </>
      )}

      {tab === "connected" && (
        <>
          <div className="ih-strip" data-hub-strip data-tour="integrations-hub-strip">
            <div><b>{strip.connected}</b><small>{HUB.stripConnected}</small></div>
            <div className={strip.needsYou ? "w" : ""}><b>{strip.needsYou}</b><small>{HUB.stripNeedsYou}</small></div>
            <div><b>{strip.waiting}</b><small>{HUB.stripWaiting}</small></div>
            <div data-hub-last-check><b>{INTEGRATIONS_APP_PAGES ? lastCheckWords(checkedAt) : checkedAt ? checkedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "..."}</b><small>{HUB.stripLastCheck}</small></div>
          </div>
          <div className="ih-card" data-tour="integrations-hub-connected">
            {rows.length === 0 && <p className="ih-em">{HUB.noneConnected}</p>}
            {rows.map((r) => {
              const tone: Tone = r.group === "needs_you" ? "warn" : r.group === "waiting" ? "grey" : "ok";
              const pill = r.group === "waiting" ? "Not set up yet" : r.state.pill || (r.group === "needs_you" ? "Needs reconnect" : "Connected");
              return (
                <div key={r.app.key} className="ih-conn" data-hub-connected-row={r.app.key} data-hub-group={r.group}>
                  <Logo app={r.app} />
                  <div>
                    <div className="n">{r.name} <Pill text={pill} tone={tone} /></div>
                    <div className="d">{r.group === "waiting" ? r.state.why : r.state.detail}</div>
                    {r.group === "needs_you" && r.state.why && <div className="why">{r.state.why}</div>}
                    {accountStep?.key === r.app.key && (
                      <div className="ih-banner plain" style={{ marginTop: 6 }} data-hub-account-step={r.app.key}>
                        {accountStep.step.lines.map((line) => <p key={line} style={{ margin: "0 0 4px" }}>{line}</p>)}
                        <div className="ih-btns" style={{ marginTop: 6 }}>
                          <a className="ih-btn sm" href={accountStep.step.signOutUrl} target="_blank" rel="noopener noreferrer">{accountStep.step.signOutLabel}</a>
                          <button type="button" className="ih-btn sm pri" onClick={() => void reconnect(r)}>{HUB.connect}</button>
                          <button type="button" className="ih-btn sm ghost" onClick={() => setAccountStep(null)}>{HUB.cancel}</button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="ih-act">
                    {r.group === "needs_you" ? (
                      <>
                        <button type="button" className="ih-btn pri" disabled={busy === `re:${r.app.key}`} onClick={() => void reconnect(r)} data-hub-reconnect={r.app.key}>{r.app.key === "stripe" ? "Continue setup" : HUB.reconnect}</button>
                        {r.app.provider && r.app.key !== "stripe" && <button type="button" className="ih-lnk" onClick={() => different(r)} data-hub-different={r.app.key}>{HUB.differentAccount(r.app.provider)}</button>}
                      </>
                    ) : r.group === "waiting" ? (
                      <>
                        {r.app.key === "gusto" ? <Link to={r.app.to} className="ih-btn">{HUB.importReport}</Link> : <Link to={r.app.to} className="ih-btn">{HUB.open}</Link>}
                        {asked.has(r.app.key) ? <Pill text={HUB.youAsked} tone="argus" /> : <button type="button" className="ih-lnk" onClick={() => void tellMe(r.app)}>{HUB.tellMe}</button>}
                      </>
                    ) : (
                      <Link to={r.app.to} className="ih-lnk">{HUB.open}</Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {needsYou.some((r) => r.state.reconnectProvider) && <p className="ih-em">{HUB.reconnectNote}</p>}
        </>
      )}

      {tab === "requests" && (
        <div className="ih-cols2" data-hub-requests>
          <div className="ih-card" data-tour="integrations-hub-requests">
            <div className="ih-btns" style={{ justifyContent: "space-between" }}>
              <span className="ih-card-ttl">{HUB.whatYouAsked}</span>
              <button type="button" className="ih-btn pri" onClick={() => setAskOpen("")} data-hub-ask-open>{HUB.askForApp}</button>
            </div>
            {requestsError && <div className="ih-err">{requestsError}</div>}
            {requests && requests.asks.length === 0 && <p className="ih-em">{HUB.nothingAsked}</p>}
            {requests && requests.asks.length > 0 && (
              <table className="ih-table">
                <thead><tr><th>{HUB.colApp}</th><th>{HUB.colStatus}</th><th>{HUB.colAsked}</th></tr></thead>
                <tbody>
                  {requests.asks.map((a) => (
                    <tr key={a.key} data-hub-ask-row={a.key}>
                      <td style={{ fontWeight: 600 }}>{a.app}{a.note && <div className="ih-em" style={{ fontWeight: 400 }}>"{a.note}"</div>}</td>
                      <td><Pill {...requestStatus(a.key)} /></td>
                      <td>{shortDate(a.asked_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="ih-card" data-tour="integrations-hub-tellme">
            <span className="ih-card-ttl">{HUB.tellMeTitle}</span>
            {requests && requests.notify.length === 0 && <p className="ih-em">{HUB.nothingTold}</p>}
            {requests?.notify.map((n) => {
              const name = appByKey(n.key)?.name || n.app || n.key;
              return (
                <div key={n.key} className="ih-kv" data-hub-notify-row={n.key}>
                  <span>{name}</span>
                  <b>{notifyStatusWords(n.key)} · <button type="button" className="ih-lnk" disabled={busy === `stop:${n.key}`} onClick={() => void stopTelling(n.key, name)} data-hub-stop={n.key}>{HUB.stopTelling}</button></b>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {askOpen !== null && (
        <AskModal
          initial={askOpen}
          email={requests?.email || null}
          onClose={() => setAskOpen(null)}
          onSend={async (app, note, notify) => {
            const r = await oliver.post<HubRequests>("/integrations/ask", { app, note, notify });
            setRequests(r); setAskOpen(null); setNotice(HUB.sent(app));
            const n = new URLSearchParams(params); n.set("tab", "requests"); setParams(n, { replace: true });
          }}
        />
      )}
    </div>
  );
}

function AskModal({ initial, email, onClose, onSend }: { initial: string; email: string | null; onClose: () => void; onSend: (app: string, note: string, notify: boolean) => Promise<void> }) {
  const [app, setApp] = useState(initial);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="ih-modal-bg" role="dialog" aria-modal="true" aria-label={HUB.askForApp} data-hub-ask-modal onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="ih-modal" onSubmit={async (e) => {
        e.preventDefault();
        if (!app.trim()) { setErr("Which app? Type its name."); return; }
        setBusy(true); setErr(null);
        try { await onSend(app.trim(), note.trim(), notify); }
        catch (x) { setErr(errWords(x, "That did not send. Try again in a minute.")); setBusy(false); }
      }}>
        <span className="ih-card-ttl">{HUB.askForApp}</span>
        <div className="ih-field"><label htmlFor="ih-ask-app">{HUB.askWhich}</label><input id="ih-ask-app" value={app} onChange={(e) => setApp(e.target.value)} autoFocus maxLength={120} data-hub-ask-app /></div>
        <div className="ih-field"><label htmlFor="ih-ask-note">{HUB.askWhat}</label><textarea id="ih-ask-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} data-hub-ask-note /></div>
        <label className={`ih-radio${notify ? " on" : ""}`}>
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} data-hub-ask-notify />
          <div><b>{HUB.askNotify}</b><div className="ih-em">{HUB.askNotifyTo(email)}</div></div>
        </label>
        {err && <div className="ih-err" role="alert">{err}</div>}
        <div className="ih-btns" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="ih-btn ghost" onClick={onClose}>{HUB.cancel}</button>
          <button type="submit" className="ih-btn pri" disabled={busy} data-hub-ask-send>{busy ? "Sending..." : HUB.send}</button>
        </div>
      </form>
    </div>
  );
}

export default IntegrationsHubPage;
