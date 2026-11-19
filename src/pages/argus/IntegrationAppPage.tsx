// IntegrationAppPage - ARGUS > Connections > Integrations > an app (/app/services/argus/integrations/:app).
// Approved mockup screen 4 (QuickBooks Online, "the template every app uses") in today's state, screen 5's
// right side: "Not set up yet" until IDA's Intuit app is approved (T-INTUIT), with Tell me when it's ready.
// Six parts in the mockup's order: What IDA reads / writes / Never, Used by, Your plan, Your connection,
// Needs attention, Activity. When QuickBooks can connect, Your connection, Needs attention, Send now,
// Try again and Disconnect use OLIVER's existing QuickBooks routes (the OLIVER > Settings card stays as
// it is until Brandon walks both: question 4). LATER (Q1 2027, not dropped): the two-mode connect
// ("QuickBooks keeps my books" / "I'm moving my books to STELLA"), the Mode row and its Change, and the
// full sync log in Activity. An app with no page of its own opens the screen that manages it today.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { type QboStatus, type QboAttentionItem, attentionItemLabel, lastSyncLine } from "../../lib/quickbooksConnection";
import {
  HUB, HUB_ROUTE, APP_PAGE, APP_PAGES, appByKey, categoryChips, qboLive, stateFor, askedKeys, type HubRequests, type LiveState,
} from "../../lib/integrationsHub";
import { HUB_CSS } from "./hubStyles";
import { Logo, Pill } from "./IntegrationsHubPage";

const fmt = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

export function IntegrationAppPage() {
  const { app: key = "" } = useParams();
  const app = appByKey(key);
  const content = APP_PAGES[key];
  const oliver = useOliverApi();
  const [status, setStatus] = useState<QboStatus | null>(null);
  const [items, setItems] = useState<QboAttentionItem[]>([]);
  const [requests, setRequests] = useState<HubRequests | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!oliver.ready || key !== "quickbooks") return;
    try {
      const s = await oliver.get<QboStatus>("/accounting/qbo/status");
      setStatus(s);
      if (s?.connected && s.needs_attention > 0) setItems((await oliver.get<{ items: QboAttentionItem[] }>("/accounting/qbo/needs-attention"))?.items || []);
      else setItems([]);
    } catch { setStatus(null); }
  }, [oliver, key]);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (!oliver.ready) return;
    oliver.get<HubRequests>("/integrations").then(setRequests).catch(() => {});
  }, [oliver]);

  const live: LiveState = useMemo(() => (app ? (key === "quickbooks" ? qboLive(status) : null) || stateFor(app, {}) : { state: "not_connected" }), [app, key, status]);

  if (!app) return <Navigate to={HUB_ROUTE} replace />;
  if (!content) return <Navigate to={app.to} replace />;

  const category = categoryChips().find((c) => c.key === app.category)?.label || "";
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
    const r = await oliver.post<{ auth_url: string }>("/accounting/qbo/connect", {});
    if (r?.auth_url) window.location.assign(r.auth_url);
  });
  const disconnect = () => { if (window.confirm(APP_PAGE.disconnectConfirm)) void act("disconnect", async () => { await oliver.del("/accounting/qbo"); await reload(); }); };
  const sendNow = () => act("push", async () => {
    const r = await oliver.post<{ pushed: number; skipped: number; failed: number }>("/accounting/qbo/push-now", {});
    setNotice(`Sent ${r?.pushed ?? 0}${r?.failed ? `, ${r.failed} not sent` : ""}.`);
    await reload();
  });
  const retry = (item: QboAttentionItem) => act(`retry:${item.queue_id}`, async () => { await oliver.post(`/accounting/qbo/needs-attention/${item.queue_id}/retry`, {}); await reload(); });

  return (
    <div className="ih" data-integration-app={app.key}>
      <style>{HUB_CSS}</style>
      <Link to={HUB_ROUTE} className="ih-back" data-tour="integration-app-back">{"←"} {APP_PAGE.back}</Link>
      <section className="ih-head" data-tour="integration-app-head">
        <div className="ih-btns" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div className="ih-btns" style={{ gap: 12, alignItems: "center" }}>
            <Logo app={app} large />
            <div>
              <h1 className="ih-t">{app.name}</h1>
              <div className="ih-s">{category} · <Pill {...pill} />{live.state === "connected" && status?.realm_id ? ` to company ${status.realm_id}` : ""}</div>
            </div>
          </div>
          {connected && (
            <div className="ih-act">
              <button type="button" className="ih-btn" disabled={busy === "disconnect"} onClick={disconnect} data-app-disconnect>{APP_PAGE.disconnect}</button>
              <button type="button" className="ih-lnk" disabled={busy === "connect"} onClick={() => void connect()}>{live.state === "needs_reconnect" ? HUB.reconnect : APP_PAGE.differentCompany}</button>
            </div>
          )}
        </div>
      </section>

      {notice && <div className="ih-note" role="status">{notice}</div>}
      {error && <div className="ih-err" role="alert">{error}</div>}

      {!connected && (
        <div className="ih-card" data-app-not-connected data-tour="integration-app-connect">
          {live.state === "not_set_up" && <div className="ih-banner plain">{APP_PAGE.notSetUpBanner}</div>}
          <div className="ih-btns">
            <button type="button" className={`ih-btn${live.state === "not_set_up" ? " off" : " pri"}`} disabled={live.state === "not_set_up" || busy === "connect"} onClick={() => void connect()} data-app-connect>{APP_PAGE.connectQuickBooks}</button>
            {asked ? <Pill text={HUB.youAsked} tone="argus" /> : <button type="button" className="ih-btn" disabled={busy === "tell" || !oliver.ready} onClick={() => void tellMe()} data-app-tell>{HUB.tellMe}</button>}
          </div>
        </div>
      )}

      <div className="ih-cols2">
        <div className="ih-card" data-tour="integration-app-reads">
          <span className="ih-card-ttl">{APP_PAGE.reads}</span>
          <ul className="ih-list">{content.reads.map((t) => <li key={t}>{t}</li>)}</ul>
          <span className="ih-card-ttl">{APP_PAGE.writes}</span>
          <ul className="ih-list">{content.writes.map((t) => <li key={t}>{t}</li>)}</ul>
          <span className="ih-card-ttl">{APP_PAGE.never}</span>
          <ul className="ih-list">{content.never.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div className="ih-card" data-tour="integration-app-used-by">
          <span className="ih-card-ttl">{APP_PAGE.usedBy}</span>
          {content.usedBy.map((r) => <div key={r.label} className="ih-kv"><span>{r.label}</span><b>{r.value}</b></div>)}
          <span className="ih-card-ttl" style={{ marginTop: 6 }}>{APP_PAGE.plan}</span>
          {content.plan.map((r) => <div key={r.label} className="ih-kv"><span>{r.label}</span><b>{r.value}</b></div>)}
        </div>
      </div>

      <div className="ih-cols2">
        <div className="ih-card" data-tour="integration-app-connection">
          <span className="ih-card-ttl">{APP_PAGE.connection}</span>
          <div className="ih-kv"><span>{APP_PAGE.company}</span><b>{connected && status?.realm_id ? status.realm_id : APP_PAGE.notConnected}</b></div>
          <div className="ih-kv"><span>{APP_PAGE.connectedOn}</span><b>{connected ? fmt(status?.connected_at) : "-"}</b></div>
          <div className="ih-kv"><span>{APP_PAGE.health}</span><b>{live.state === "connected" ? <><Pill text={APP_PAGE.working} tone="ok" /> {lastSyncLine(status)}</> : <Pill {...pill} />}</b></div>
          <div className="ih-kv"><span>{APP_PAGE.sendsEvery}</span><b>{APP_PAGE.every15}{connected && <> · <button type="button" className="ih-lnk" disabled={busy === "push"} onClick={() => void sendNow()} data-app-send-now>{APP_PAGE.sendNow}</button></>}</b></div>
        </div>
        <div className="ih-card" data-tour="integration-app-attention">
          <span className="ih-card-ttl">{APP_PAGE.attention} {items.length > 0 && <Pill text={String(items.length)} tone="warn" />}</span>
          {items.length === 0 && <p className="ih-em">{APP_PAGE.nothingNeeds}</p>}
          {items.map((it) => (
            <div key={it.queue_id} className="ih-banner warn">
              <b>{attentionItemLabel(it)} was not sent.</b> {it.reason}
              <div className="ih-btns" style={{ marginTop: 6 }}><button type="button" className="ih-btn sm" disabled={busy === `retry:${it.queue_id}`} onClick={() => void retry(it)}>{APP_PAGE.tryAgain}</button></div>
            </div>
          ))}
        </div>
      </div>

      <div className="ih-card" data-tour="integration-app-activity">
        <span className="ih-card-ttl">{APP_PAGE.activity}</span>
        {connected && status?.last_sync_at ? (
          <table className="ih-table">
            <thead><tr><th>{APP_PAGE.colWhen}</th><th>{APP_PAGE.colWhat}</th><th>{APP_PAGE.colResult}</th></tr></thead>
            <tbody>
              <tr><td>{fmt(status.last_sync_at)}</td><td>OLIVER to QuickBooks</td><td><Pill text={items.length ? `${items.length} not sent` : "Sent"} tone={items.length ? "warn" : "ok"} /></td></tr>
            </tbody>
          </table>
        ) : <p className="ih-em">{APP_PAGE.nothingYet}</p>}
      </div>
    </div>
  );
}

export default IntegrationAppPage;
