// IntegrationAppPage - ARGUS > Connections > Integrations > an app (/app/services/argus/integrations/:app).
// Every app page is drawn by ONE template (ConnectorPage: approved mockup screen 4, "the template every
// app uses"; scope 3.2). This file routes the address and owns the QuickBooks Online page; the pages for
// what Settings > Connected Accounts holds are integrationAppPages.tsx.
//
// QuickBooks Online: "Not set up yet" until IDA's Intuit app is approved (T-INTUIT; screen 5's right
// side), with Tell me when it's ready. When QuickBooks can connect, Your connection, Needs attention,
// Send now, Try again and Disconnect use OLIVER's existing QuickBooks routes (the OLIVER > Settings card
// stays as it is until Brandon walks both: question 4).
//
// Behind the app-pages switch (config/featureFlags INTEGRATIONS_APP_PAGES; off = the page of 19 Nov):
//   - the other app pages (off: an app with no page opens the screen that manages it today);
//   - the two-mode connect (screen 5 left): Connect opens "How do you use QuickBooks?"; "QuickBooks keeps
//     my books" goes on to Intuit with the mode inside the signed state (oliver-api, migration 365);
//     "I'm moving my books to STELLA" opens Move from QuickBooks, which has its own read-only connection
//     (a sending connection would write OLIVER's invoices into the QuickBooks the owner is leaving);
//   - the Mode row with Change on Your connection (screen 4);
//   - phone panes.
// LATER (not dropped): the full sync log in Activity (the framework's, Q1 2027).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useHasStella } from "../../hooks/useHasStella";
import { INTEGRATIONS_APP_PAGES } from "../../config/featureFlags";
import { type QboStatus, type QboAttentionItem, attentionItemLabel, lastSyncLine } from "../../lib/quickbooksConnection";
import {
  HUB, HUB_ROUTE, APP_PAGE, QBO_MODE, appByKey, pageContentFor, qboLive, qboModeLabel, plainReason, stateFor, askedKeys,
  type HubApp, type AppPageContent, type HubRequests, type LiveState, type BooksMode,
} from "../../lib/integrationsHub";
import { MOVE_ROUTES, MOVE_LINE, MOVE_FROM_INTEGRATION } from "../stella/accounting/moveQboWords";
import { Pill } from "./IntegrationsHubPage";
import { ConnectorPage } from "./ConnectorPage";
import { ConnectorAppPage } from "./integrationAppPages";

const fmt = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

export function IntegrationAppPage() {
  const { app: key = "" } = useParams();
  const app = appByKey(key);
  const content = pageContentFor(key, INTEGRATIONS_APP_PAGES);
  if (!app) return <Navigate to={HUB_ROUTE} replace />;
  if (!content) return <Navigate to={app.to} replace />;
  if (key === "quickbooks") return <QuickBooksPage app={app} content={content} />;
  return <ConnectorAppPage app={app} content={content} />;
}

function QuickBooksPage({ app, content }: { app: HubApp; content: AppPageContent }) {
  const oliver = useOliverApi();
  const navigate = useNavigate();
  const hasStella = useHasStella();
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState<QboStatus | null>(null);
  const [items, setItems] = useState<QboAttentionItem[]>([]);
  const [requests, setRequests] = useState<HubRequests | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modeWindow, setModeWindow] = useState<"connect" | "change" | null>(null);

  const reload = useCallback(async () => {
    if (!oliver.ready) return;
    try {
      const s = await oliver.get<QboStatus>("/accounting/qbo/status");
      setStatus(s);
      if (s?.connected && s.needs_attention > 0) setItems((await oliver.get<{ items: QboAttentionItem[] }>("/accounting/qbo/needs-attention"))?.items || []);
      else setItems([]);
    } catch { setStatus(null); }
  }, [oliver]);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (!oliver.ready) return;
    oliver.get<HubRequests>("/integrations").then(setRequests).catch(() => {});
  }, [oliver]);
  // Back from Intuit (a connect started on this page): say what happened, in words, and clean the address.
  useEffect(() => {
    const outcome = params.get("qbo");
    if (!outcome) return;
    if (outcome === "connected") setNotice(QBO_MODE.connectedNow);
    else setError(plainReason(params.get("message"), QBO_MODE.notConnectedNow));
    const next = new URLSearchParams(params);
    for (const k of ["qbo", "message", "code"]) next.delete(k);
    setParams(next, { replace: true });
  }, [params, setParams]);

  const live: LiveState = useMemo(() => qboLive(status) || stateFor(app, {}), [app, status]);

  const connected = live.state === "connected" || live.state === "needs_reconnect";
  const asked = askedKeys(requests).has(app.key);
  const pill = live.state === "connected" ? { text: "Connected", tone: "ok" as const }
    : live.state === "needs_reconnect" ? { text: "Needs reconnect", tone: "warn" as const }
    : live.state === "not_set_up" ? { text: "Not set up yet", tone: "grey" as const }
    : { text: APP_PAGE.notConnected, tone: "grey" as const };

  async function act(name: string, fn: () => Promise<void>) {
    setBusy(name); setError(null); setNotice(null);
    try { await fn(); } catch (e) { setError((e as Error)?.message || "That did not work. Try again in a minute."); } finally { setBusy(null); }
  }
  const tellMe = () => act("tell", async () => { setRequests(await oliver.post<HubRequests>("/integrations/notify", { key: app.key, app: app.name })); setNotice(HUB.told(app.name)); });
  const connect = () => act("connect", async () => {
    // Reconnect, or another company: no question (the mode already chosen stays with the connection).
    const r = await oliver.post<{ auth_url: string }>("/accounting/qbo/connect", INTEGRATIONS_APP_PAGES ? { from: "integrations" } : {});
    if (r?.auth_url) window.location.assign(r.auth_url);
  });
  const startConnect = () => {
    if (INTEGRATIONS_APP_PAGES) { setModeWindow("connect"); return; }
    void connect();
  };
  const continueWith = (mode: BooksMode) => {
    if (mode === "moving_to_stella") { navigate(hasStella ? MOVE_ROUTES.stella : MOVE_ROUTES.oliver); return; }
    void act("connect", async () => {
      const r = await oliver.post<{ auth_url: string }>("/accounting/qbo/connect", { mode: "keeps_books", from: "integrations" });
      if (r?.auth_url) window.location.assign(r.auth_url);
    });
  };
  const saveMode = (mode: BooksMode) => act("mode", async () => {
    await oliver.put("/accounting/qbo/mode", { mode });
    setModeWindow(null);
    await reload();
    setNotice(QBO_MODE.saved(qboModeLabel(mode)));
  });
  const disconnect = () => { if (window.confirm(APP_PAGE.disconnectConfirm)) void act("disconnect", async () => { await oliver.del("/accounting/qbo"); await reload(); }); };
  const sendNow = () => act("push", async () => {
    const r = await oliver.post<{ pushed: number; skipped: number; failed: number }>("/accounting/qbo/push-now", {});
    setNotice(`Sent ${r?.pushed ?? 0}${r?.failed ? `, ${r.failed} not sent` : ""}.`);
    await reload();
  });
  const retry = (item: QboAttentionItem) => act(`retry:${item.queue_id}`, async () => { await oliver.post(`/accounting/qbo/needs-attention/${item.queue_id}/retry`, {}); await reload(); });
  const moving = INTEGRATIONS_APP_PAGES && connected && status?.mode === "moving_to_stella";
  const moveRoute = hasStella ? MOVE_ROUTES.stella : MOVE_ROUTES.oliver;

  return (
    <ConnectorPage
      app={app}
      content={content}
      panes={INTEGRATIONS_APP_PAGES}
      pill={pill}
      headTail={live.state === "connected" && status?.realm_id ? ` to company ${status.realm_id}` : ""}
      notice={notice}
      error={error}
      attentionCount={items.length}
      headActions={connected && (
        <>
          <button type="button" className="ih-btn" disabled={busy === "disconnect"} onClick={disconnect} data-app-disconnect>{APP_PAGE.disconnect}</button>
          <button type="button" className="ih-lnk" disabled={busy === "connect"} onClick={() => void connect()}>{live.state === "needs_reconnect" ? HUB.reconnect : APP_PAGE.differentCompany}</button>
        </>
      )}
      connectCard={!connected && (
        <div className="ih-card" data-app-not-connected data-tour="integration-app-connect">
          {live.state === "not_set_up" && <div className="ih-banner plain">{APP_PAGE.notSetUpBanner}</div>}
          <div className="ih-banner plain" data-app-move-from-qbo>
            <b>{MOVE_FROM_INTEGRATION.title}</b> {MOVE_FROM_INTEGRATION.lead} {hasStella === false ? MOVE_LINE.oliver : MOVE_LINE.full}
            <ul style={{ margin: "6px 0", paddingLeft: 18 }}>
              <li>{MOVE_FROM_INTEGRATION.withConnect}</li>
              <li>{MOVE_FROM_INTEGRATION.withFiles}</li>
            </ul>
            <Link to={moveRoute} className="ih-btn pri" data-app-move-link>{MOVE_FROM_INTEGRATION.button}</Link>
          </div>
          <div className="ih-btns">
            <button type="button" className={`ih-btn${live.state === "not_set_up" ? " off" : " pri"}`} disabled={live.state === "not_set_up" || busy === "connect"} onClick={startConnect} data-app-connect>{APP_PAGE.connectQuickBooks}</button>
            {live.state === "not_set_up" && (asked ? <Pill text={HUB.youAsked} tone="argus" /> : <button type="button" className="ih-btn" disabled={busy === "tell" || !oliver.ready} onClick={() => void tellMe()} data-app-tell>{HUB.tellMe}</button>)}
          </div>
        </div>
      )}
      usedBy={moving ? content.usedBy.map((r) => (
        <div key={r.label} className="ih-kv"><span>{r.label}</span><b>{r.label === "STELLA" ? <Link to={moveRoute} className="ih-lnk">{QBO_MODE.openMove}</Link> : r.value}</b></div>
      )) : undefined}
      connection={(
        <>
          <div className="ih-kv"><span>{APP_PAGE.company}</span><b>{connected && status?.realm_id ? status.realm_id : APP_PAGE.notConnected}</b></div>
          {INTEGRATIONS_APP_PAGES && connected && (
            <div className="ih-kv" data-app-mode><span>{QBO_MODE.modeRow}</span><b>{qboModeLabel(status?.mode)} · <button type="button" className="ih-lnk" disabled={busy === "mode"} onClick={() => setModeWindow("change")} data-app-mode-change>{QBO_MODE.change}</button></b></div>
          )}
          {moving && <p className="ih-em" data-app-mode-moving>{QBO_MODE.movingNote} <Link to={moveRoute} className="ih-lnk">{QBO_MODE.openMove}</Link></p>}
          <div className="ih-kv"><span>{APP_PAGE.connectedOn}</span><b>{connected ? fmt(status?.connected_at) : "-"}</b></div>
          <div className="ih-kv"><span>{APP_PAGE.health}</span><b>{live.state === "connected" ? <><Pill text={APP_PAGE.working} tone="ok" /> {lastSyncLine(status)}</> : <Pill {...pill} />}</b></div>
          <div className="ih-kv"><span>{APP_PAGE.sendsEvery}</span><b>{APP_PAGE.every15}{connected && <> · <button type="button" className="ih-lnk" disabled={busy === "push"} onClick={() => void sendNow()} data-app-send-now>{APP_PAGE.sendNow}</button></>}</b></div>
        </>
      )}
      attention={(
        <>
          {items.length === 0 && <p className="ih-em">{APP_PAGE.nothingNeeds}</p>}
          {items.map((it) => (
            <div key={it.queue_id} className="ih-banner warn">
              <b>{attentionItemLabel(it)} was not sent.</b> {it.reason}
              <div className="ih-btns" style={{ marginTop: 6 }}><button type="button" className="ih-btn sm" disabled={busy === `retry:${it.queue_id}`} onClick={() => void retry(it)}>{APP_PAGE.tryAgain}</button></div>
            </div>
          ))}
        </>
      )}
      activity={connected && status?.last_sync_at ? (
        <table className="ih-table">
          <thead><tr><th>{APP_PAGE.colWhen}</th><th>{APP_PAGE.colWhat}</th><th>{APP_PAGE.colResult}</th></tr></thead>
          <tbody>
            <tr><td>{fmt(status.last_sync_at)}</td><td>OLIVER to QuickBooks</td><td><Pill text={items.length ? `${items.length} not sent` : "Sent"} tone={items.length ? "warn" : "ok"} /></td></tr>
          </tbody>
        </table>
      ) : <p className="ih-em">{APP_PAGE.nothingYet}</p>}
    >
      {modeWindow && (
        <ModeWindow
          kind={modeWindow}
          current={modeWindow === "change" ? (status?.mode || "keeps_books") : null}
          busy={busy === "connect" || busy === "mode"}
          onClose={() => setModeWindow(null)}
          onDone={(mode) => (modeWindow === "connect" ? continueWith(mode) : void saveMode(mode))}
        />
      )}
    </ConnectorPage>
  );
}

/** "How do you use QuickBooks?" (mockup screen 5): the two choices, then Continue to QuickBooks (or Save, from Change). */
function ModeWindow({ kind, current, busy, onClose, onDone }: { kind: "connect" | "change"; current: BooksMode | null; busy: boolean; onClose: () => void; onDone: (mode: BooksMode) => void }) {
  const [mode, setMode] = useState<BooksMode>(current || "keeps_books");
  return (
    <div className="ih-modal-bg" role="dialog" aria-modal="true" aria-label={QBO_MODE.title} data-app-mode-window={kind} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ih-modal">
        <span className="ih-card-ttl">{QBO_MODE.title}</span>
        <label className={`ih-radio${mode === "keeps_books" ? " on" : ""}`}>
          <input type="radio" name="qbo-mode" checked={mode === "keeps_books"} onChange={() => setMode("keeps_books")} data-app-mode-option="keeps_books" />
          <div><b>{QBO_MODE.keeps.label}</b><div className="ih-em">{QBO_MODE.keeps.body}</div></div>
        </label>
        <label className={`ih-radio${mode === "moving_to_stella" ? " on" : ""}`}>
          <input type="radio" name="qbo-mode" checked={mode === "moving_to_stella"} onChange={() => setMode("moving_to_stella")} data-app-mode-option="moving_to_stella" />
          <div><b>{QBO_MODE.moving.label}</b><div className="ih-em">{QBO_MODE.moving.body}</div></div>
        </label>
        <div className="ih-btns" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="ih-btn ghost" onClick={onClose} data-app-mode-cancel>{QBO_MODE.cancel}</button>
          <button type="button" className="ih-btn pri" disabled={busy} onClick={() => onDone(mode)} data-app-mode-continue>{kind === "connect" ? QBO_MODE.continue : QBO_MODE.save}</button>
        </div>
        {kind === "connect" && <div className="ih-em">{QBO_MODE.next}</div>}
      </div>
    </div>
  );
}

export default IntegrationAppPage;
