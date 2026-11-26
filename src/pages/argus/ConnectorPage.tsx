// ConnectorPage - the ONE template every app page under ARGUS > Connections > Integrations uses
// (scope SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 3.2; approved mockup screen 4, "the
// template every app uses"). Header (logo, name, category, state, the action and "Use a different
// account" under it), then always in this order: What IDA reads / What IDA writes / Never, Used by,
// Your plan, Your connection, Needs attention, Activity, Settings (only apps that have settings).
// The page that owns an app fills the parts (IntegrationAppPage: QuickBooks Online;
// integrationAppPages: Google Analytics, Search Console, Bing, Google Business Profile, Stripe, Lead
// intake). This file is layout only: no API calls.
//
// Phone width (Brandon, 20 Nov 2026: panes, not long scroll): with `panes` on, the parts become five
// panes under the header, one at a time, Connection (the summary) first. Wider screens show every
// part, as the mockup does. `panes` is the app-pages switch (config/featureFlags
// INTEGRATIONS_APP_PAGES); off, the page is exactly the QuickBooks page of 19 Nov.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { APP_PAGE, HUB_ROUTE, PANES, categoryChips, type AppPageContent, type HubApp, type PaneKey, type Tone } from "../../lib/integrationsHub";
import { HUB_CSS } from "./hubStyles";
import { Logo, Pill } from "./IntegrationsHubPage";

export interface ConnectorPageProps {
  app: HubApp;
  content: AppPageContent;
  pill: { text: string; tone: Tone };
  /** After the state pill: " to company 123". */
  headTail?: ReactNode;
  /** The header's right side when connected: the action and the "Use a different account" link under it. */
  headActions?: ReactNode;
  notice?: string | null;
  error?: string | null;
  /** Not connected: the card with the reason and the Connect button. */
  connectCard?: ReactNode;
  /** Replaces the catalog's Used by rows when the page knows more (QuickBooks: the mode). */
  usedBy?: ReactNode;
  connection: ReactNode;
  attention: ReactNode;
  attentionCount?: number;
  activity: ReactNode;
  settings?: ReactNode;
  panes: boolean;
  /** Windows the page opens (pickers, the two-mode window) and its toast. */
  children?: ReactNode;
}

export function ConnectorPage({
  app, content, pill, headTail, headActions, notice, error, connectCard, usedBy, connection, attention, attentionCount = 0, activity, settings, panes, children,
}: ConnectorPageProps) {
  const [pane, setPane] = useState<PaneKey>("connection");
  // The shell keeps its scroll between pages: a tile far down the hub must still open this page at its top.
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollIntoView({ block: "start" }); }, [app.key]);
  const category = categoryChips().find((c) => c.key === app.category)?.label || "";
  // On a phone only the picked pane shows (hubStyles .ih-paned); wider screens ignore the mark.
  const card = (key: PaneKey) => (panes ? `ih-card${pane === key ? " on" : ""}` : "ih-card");
  const mark = (key: PaneKey) => (panes ? key : undefined);

  return (
    <div className={panes ? "ih ih-paned" : "ih"} data-integration-app={app.key} ref={top}>
      <style>{HUB_CSS}</style>
      <Link to={HUB_ROUTE} className="ih-back" data-tour="integration-app-back">{"←"} {APP_PAGE.back}</Link>
      <section className="ih-head" data-tour="integration-app-head">
        <div className="ih-btns" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div className="ih-btns" style={{ gap: 12, alignItems: "center" }}>
            <Logo app={app} large />
            <div>
              <h1 className="ih-t">{app.name}</h1>
              <div className="ih-s">{category} · <Pill {...pill} />{headTail}</div>
            </div>
          </div>
          {headActions && <div className="ih-act">{headActions}</div>}
        </div>
        {panes && (
          <div className="ih-tabs ih-panes" role="tablist" data-tour="integration-app-panes">
            {PANES.filter((p) => p.key !== "settings" || settings).map((p) => (
              <button key={p.key} type="button" role="tab" aria-selected={pane === p.key} className={pane === p.key ? "on" : ""} onClick={() => setPane(p.key)} data-app-pane-tab={p.key}>
                {p.label}
                {p.key === "connection" && attentionCount > 0 && <span className="ih-ct w">{attentionCount}</span>}
              </button>
            ))}
          </div>
        )}
      </section>

      {notice && <div className="ih-note" role="status">{notice}</div>}
      {error && <div className="ih-err" role="alert">{error}</div>}

      {connectCard}

      <div className="ih-cols2">
        <div className={card("does")} data-pane={mark("does")} data-tour="integration-app-reads">
          <span className="ih-card-ttl">{APP_PAGE.reads}</span>
          <ul className="ih-list">{content.reads.map((t) => <li key={t}>{t}</li>)}</ul>
          <span className="ih-card-ttl">{APP_PAGE.writes}</span>
          <ul className="ih-list">{content.writes.map((t) => <li key={t}>{t}</li>)}</ul>
          <span className="ih-card-ttl">{APP_PAGE.never}</span>
          <ul className="ih-list">{content.never.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div className={card("used")} data-pane={mark("used")} data-tour="integration-app-used-by">
          <span className="ih-card-ttl">{APP_PAGE.usedBy}</span>
          {usedBy || content.usedBy.map((r) => <div key={r.label} className="ih-kv"><span>{r.label}</span><b>{r.value}</b></div>)}
          <span className="ih-card-ttl" style={{ marginTop: 6 }}>{APP_PAGE.plan}</span>
          {content.plan.map((r) => <div key={r.label} className="ih-kv"><span>{r.label}</span><b>{r.value}</b></div>)}
        </div>
      </div>

      <div className="ih-cols2">
        <div className={card("connection")} data-pane={mark("connection")} data-tour="integration-app-connection">
          <span className="ih-card-ttl">{APP_PAGE.connection}</span>
          {connection}
        </div>
        <div className={card("connection")} data-pane={mark("connection")} data-tour="integration-app-attention">
          <span className="ih-card-ttl">{APP_PAGE.attention} {attentionCount > 0 && <Pill text={String(attentionCount)} tone="warn" />}</span>
          {attention}
        </div>
      </div>

      <div className={card("activity")} data-pane={mark("activity")} data-tour="integration-app-activity">
        <span className="ih-card-ttl">{APP_PAGE.activity}</span>
        {activity}
      </div>

      {settings && (
        <div className={card("settings")} data-pane={mark("settings")} data-tour="integration-app-settings">
          <span className="ih-card-ttl">{APP_PAGE.settings}</span>
          {settings}
        </div>
      )}

      {children}
    </div>
  );
}

export default ConnectorPage;
